const db = require('../db');
const { generateId } = require('../utils/idGenerator');

const createOrder = async (req, res) => {
    const { amount, currency = 'INR', receipt, notes } = req.body;
    const merchantId = req.merchant.id;

    if (!amount || !Number.isInteger(amount) || amount < 100) {
        return res.status(400).json({
            error: {
                code: "BAD_REQUEST_ERROR",
                description: "amount must be at least 100"
            }
        });
    }

    // Generate unique ID
    let orderId;
    let isUnique = false;
    while (!isUnique) {
        orderId = generateId('order_');
        const check = await db.query('SELECT id FROM orders WHERE id = $1', [orderId]);
        if (check.rows.length === 0) isUnique = true;
    }

    try {
        const query = `
            INSERT INTO orders (id, merchant_id, amount, currency, receipt, notes)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `;
        const values = [orderId, merchantId, amount, currency, receipt, notes || {}];
        const result = await db.query(query, values);

        const order = result.rows[0];
        // Ensure timestamp format matches spec if needed (ISO string is default in JS Date)
        // PG returns Date objects.

        res.status(201).json({
            id: order.id,
            merchant_id: order.merchant_id,
            amount: order.amount,
            currency: order.currency,
            receipt: order.receipt,
            notes: order.notes,
            status: order.status,
            created_at: new Date(order.created_at).toISOString(),
            // updated_at omitted in creation response in spec? No, it implies returning all fields.
        });
    } catch (err) {
        console.error('Create Order Error:', err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR", description: "Internal Server Error" } });
    }
};

const getOrder = async (req, res) => {
    const { order_id } = req.params;

    // Spec says: Auth required for GET /orders/{id}. 
    // And "Verify order exists and belongs to the authenticated merchant" (implied strictness)
    // Actually Get Order spec just says Auth Headers required. Usually implies ownership check.

    try {
        const result = await db.query('SELECT * FROM orders WHERE id = $1', [order_id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: { code: "NOT_FOUND_ERROR", description: "Order not found" }
            });
        }

        const order = result.rows[0];
        // Ownership check? If req.merchant is present (Auth middleware used).
        if (req.merchant && order.merchant_id !== req.merchant.id) {
            return res.status(404).json({ // Security by obscurity, or 403
                error: { code: "NOT_FOUND_ERROR", description: "Order not found" }
            });
        }

        res.status(200).json({
            id: order.id,
            merchant_id: order.merchant_id,
            amount: order.amount,
            currency: order.currency,
            receipt: order.receipt,
            notes: order.notes,
            status: order.status,
            created_at: new Date(order.created_at).toISOString(),
            updated_at: new Date(order.updated_at).toISOString()
        });

    } catch (err) {
        console.error('Get Order Error:', err);
        res.status(500).json({ error: { code: "INTERNAL_ERROR" } });
    }
};

// Public endpoint for Checkout Page
const getOrderPublic = async (req, res) => {
    const { order_id } = req.params;
    try {
        const result = await db.query('SELECT id, amount, currency, status, merchant_id FROM orders WHERE id = $1', [order_id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: { code: "NOT_FOUND_ERROR", description: "Order not found" } });
        }

        const order = result.rows[0];
        // Return only safe details
        res.status(200).json({
            id: order.id,
            amount: order.amount,
            currency: order.currency,
            status: order.status
            // merchant_id needed? Maybe not.
        });
    } catch (err) {
        res.status(500).json({ error: { code: "INTERNAL_ERROR" } });
    }
};

module.exports = { createOrder, getOrder, getOrderPublic };
