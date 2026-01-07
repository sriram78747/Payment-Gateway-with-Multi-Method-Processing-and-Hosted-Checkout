const db = require('../db');

const getTestMerchant = async (req, res) => {
    try {
        const email = 'test@example.com';
        const result = await db.query('SELECT id, email, api_key FROM merchants WHERE email = $1', [email]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: { code: "NOT_FOUND_ERROR" } });
        }

        const merchant = result.rows[0];
        res.status(200).json({
            id: merchant.id,
            email: merchant.email,
            api_key: merchant.api_key,
            seeded: true
        });
    } catch (err) {
        res.status(500).json({ error: { code: "INTERNAL_ERROR" } });
    }
};

module.exports = { getTestMerchant };
