const db = require('../db');
const { generateId } = require('../utils/idGenerator');
const { validateVPA, validateLuhn, getCardNetwork, validateExpiry } = require('../utils/validation');

const processPaymentLogic = async (req, res, isPublic = false) => {
    const { order_id, method, vpa, card } = req.body;
    let merchantId = null;

    // Validation 1: Order Exists
    const orderRes = await db.query('SELECT * FROM orders WHERE id = $1', [order_id]);
    if (orderRes.rows.length === 0) {
        return res.status(404).json({ error: { code: "NOT_FOUND_ERROR", description: "Order not found" } });
    }
    const order = orderRes.rows[0];
    merchantId = order.merchant_id;

    // If Auth Logic (isPublic=false), ensure order belongs to auth'd merchant
    if (!isPublic) {
        if (req.merchant && req.merchant.id !== merchantId) {
            return res.status(404).json({ error: { code: "NOT_FOUND_ERROR", description: "Order not found" } });
        }
    }

    // Validation 2: Method Specific
    let methodData = {};
    if (method === 'upi') {
        if (!validateVPA(vpa)) {
            return res.status(400).json({ error: { code: "INVALID_VPA", description: "VPA format invalid" } });
        }
        methodData = { vpa };
    } else if (method === 'card') {
        if (!card || !card.number || !card.expiry_month || !card.expiry_year || !card.cvv || !card.holder_name) {
            return res.status(400).json({ error: { code: "BAD_REQUEST_ERROR", description: "Missing card details" } });
        }
        if (!validateLuhn(card.number)) {
            return res.status(400).json({ error: { code: "INVALID_CARD", description: "Card validation failed" } });
        }
        if (!validateExpiry(card.expiry_month, card.expiry_year)) {
            return res.status(400).json({ error: { code: "EXPIRED_CARD", description: "Card expiry date invalid" } });
        }
        const network = getCardNetwork(card.number);
        const last4 = card.number.replace(/[\s-]/g, '').slice(-4);
        methodData = { card_network: network, card_last4: last4 };
    } else {
        return res.status(400).json({ error: { code: "BAD_REQUEST_ERROR", description: "Invalid payment method" } });
    }

    // Generate ID
    const paymentId = generateId('pay_');

    // Create Payment Record (Status: processing)
    const client = await db.pool.connect();
    try {
        await client.query('BEGIN');

        const insertQuery = `
            INSERT INTO payments 
            (id, order_id, merchant_id, amount, currency, method, status, vpa, card_network, card_last4)
            VALUES ($1, $2, $3, $4, $5, $6, 'processing', $7, $8, $9)
            RETURNING *
        `;
        const insertValues = [
            paymentId, order.id, merchantId, order.amount, order.currency, method,
            methodData.vpa || null, methodData.card_network || null, methodData.card_last4 || null
        ];

        const payRes = await client.query(insertQuery, insertValues);
        await client.query('COMMIT');

        const payment = payRes.rows[0];

        // Process Sync (Simulated)
        // Determine params
        const isTestMode = process.env.TEST_MODE === 'true';
        let delayMs = 1000;
        let isSuccess = true;

        if (isTestMode) {
            delayMs = parseInt(process.env.TEST_PROCESSING_DELAY) || 1000;
            isSuccess = process.env.TEST_PAYMENT_SUCCESS !== 'false'; // Default true
        } else {
            // Random delay 5-10s
            const minDelay = parseInt(process.env.PROCESSING_DELAY_MIN) || 5000;
            const maxDelay = parseInt(process.env.PROCESSING_DELAY_MAX) || 10000;
            delayMs = Math.floor(Math.random() * (maxDelay - minDelay + 1)) + minDelay;

            // Random Success
            const successRate = method === 'upi' ? (parseFloat(process.env.UPI_SUCCESS_RATE) || 0.9) : (parseFloat(process.env.CARD_SUCCESS_RATE) || 0.95);
            isSuccess = Math.random() < successRate;
        }

        // Wait
        await new Promise(resolve => setTimeout(resolve, delayMs));

        // Update Status
        let finalStatus = isSuccess ? 'success' : 'failed';
        let errCode = null;
        let errDesc = null;

        if (!isSuccess) {
            errCode = "PAYMENT_FAILED";
            errDesc = "Payment processing failed by bank";
        }

        await db.query(
            `UPDATE payments SET status = $1, error_code = $2, error_description = $3, updated_at = CURRENT_TIMESTAMP WHERE id = $4`,
            [finalStatus, errCode, errDesc, paymentId]
        );

        // Response Construction
        const finalPayment = await db.query('SELECT * FROM payments WHERE id = $1', [paymentId]); // Reload to get updated status/timestamps
        const fPay = finalPayment.rows[0];

        res.status(201).json({
            id: fPay.id,
            order_id: fPay.order_id,
            amount: fPay.amount,
            currency: fPay.currency,
            method: fPay.method,
            status: fPay.status, // Should be success/failed
            // method specific
            vpa: fPay.vpa,
            card_network: fPay.card_network,
            card_last4: fPay.card_last4,
            created_at: new Date(fPay.created_at).toISOString()
        });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Payment Processing Error:', err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR" } });
    } finally {
        client.release();
    }
};

const createPayment = async (req, res) => {
    return processPaymentLogic(req, res, false);
};

const createPaymentPublic = async (req, res) => {
    return processPaymentLogic(req, res, true);
};

const getPayment = async (req, res) => {
    const { payment_id } = req.params;
    try {
        const result = await db.query('SELECT * FROM payments WHERE id = $1', [payment_id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: { code: "NOT_FOUND_ERROR", description: "Payment not found" } });
        }
        const pay = result.rows[0];

        // Ownership Check
        if (req.merchant && pay.merchant_id !== req.merchant.id) {
            return res.status(404).json({ error: { code: "NOT_FOUND_ERROR", description: "Payment not found" } });
        }

        res.status(200).json({
            id: pay.id,
            order_id: pay.order_id,
            amount: pay.amount,
            currency: pay.currency,
            method: pay.method,
            vpa: pay.vpa,
            card_network: pay.card_network,
            card_last4: pay.card_last4, // ensure this is populated if method=card
            status: pay.status,
            created_at: new Date(pay.created_at).toISOString(),
            updated_at: new Date(pay.updated_at).toISOString()
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR" } });
    }
};

const getPaymentPublic = async (req, res) => {
    const { payment_id } = req.params;
    try {
        const result = await db.query('SELECT * FROM payments WHERE id = $1', [payment_id]);
        if (result.rows.length === 0) return res.status(404).json({ error: { code: "NOT_FOUND_ERROR" } });
        const pay = result.rows[0];

        res.status(200).json({
            id: pay.id,
            status: pay.status,
            // minimal info required for polling
            error_code: pay.error_code,
            error_description: pay.error_description
        });
    } catch (err) {
        res.status(500).json({ error: { code: "INTERNAL_ERROR" } });
    }
}

const listPayments = async (req, res) => {
    try {
        const merchantId = req.merchant.id;
        const result = await db.query(
            'SELECT * FROM payments WHERE merchant_id = $1 ORDER BY created_at DESC',
            [merchantId]
        );

        const payments = result.rows.map(pay => ({
            id: pay.id,
            order_id: pay.order_id,
            amount: pay.amount,
            method: pay.method,
            status: pay.status,
            created_at: new Date(pay.created_at).toISOString()
        }));

        res.status(200).json(payments);

    } catch (err) {
        console.error('List Payments Error:', err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR" } });
    }
};

module.exports = { createPayment, getPayment, createPaymentPublic, getPaymentPublic, listPayments };
