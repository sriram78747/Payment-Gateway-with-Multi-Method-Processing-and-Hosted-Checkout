const express = require('express');
const router = express.Router();
const { authenticateMerchant } = require('../middleware/auth');
const { createOrder, getOrder, getOrderPublic } = require('../controllers/orderController');
const { createPayment, getPayment, createPaymentPublic, getPaymentPublic, listPayments } = require('../controllers/paymentController');
const { getTestMerchant } = require('../controllers/testController');

// Test Endpoints (No Auth)
router.get('/test/merchant', getTestMerchant);

// Public Endpoints (For Checkout Page)
router.get('/orders/:order_id/public', getOrderPublic);
router.post('/payments/public', createPaymentPublic);
router.get('/payments/:payment_id/public', getPaymentPublic); // Helper for polling

// Protected Endpoints (Merchant API)
router.post('/orders', authenticateMerchant, createOrder);
router.get('/orders/:order_id', authenticateMerchant, getOrder);

router.post('/payments', authenticateMerchant, createPayment);
router.get('/payments', authenticateMerchant, listPayments);
router.get('/payments/:payment_id', authenticateMerchant, getPayment);

module.exports = router;
