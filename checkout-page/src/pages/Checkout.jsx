import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';

const Checkout = () => {
    const [searchParams] = useSearchParams();
    const orderId = searchParams.get('order_id');
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [method, setMethod] = useState(null); // 'upi' | 'card'

    // Form States
    const [vpa, setVpa] = useState('');
    const [cardData, setCardData] = useState({
        number: '',
        expiry: '',
        cvv: '',
        name: ''
    });

    // Payment State
    const [paymentStatus, setPaymentStatus] = useState('idle'); // idle, processing, success, failed
    const [paymentId, setPaymentId] = useState(null);
    const [errorMessage, setErrorMessage] = useState('');

    const pollInterval = useRef(null);

    useEffect(() => {
        if (!orderId) {
            setLoading(false);
            return;
        }

        const fetchOrder = async () => {
            try {
                const res = await axios.get(`http://localhost:8000/api/v1/orders/${orderId}/public`);
                setOrder(res.data);
            } catch (err) {
                console.error("Order fetch failed", err);
            } finally {
                setLoading(false);
            }
        };
        fetchOrder();
    }, [orderId]);

    // Polling Logic
    useEffect(() => {
        if (paymentStatus === 'processing' && paymentId) {
            pollInterval.current = setInterval(async () => {
                try {
                    const res = await axios.get(`http://localhost:8000/api/v1/payments/${paymentId}/public`);
                    const status = res.data.status;
                    if (status === 'success' || status === 'failed') {
                        setPaymentStatus(status);
                        if (status === 'failed') {
                            setErrorMessage(res.data.error_description || "Payment failed");
                        }
                        clearInterval(pollInterval.current);
                    }
                } catch (err) {
                    console.error("Poll failed", err);
                }
            }, 2000);
        }

        return () => {
            if (pollInterval.current) clearInterval(pollInterval.current);
        };
    }, [paymentStatus, paymentId]);

    const handlePayment = async (e) => {
        e.preventDefault();
        setPaymentStatus('processing');
        try {
            const payload = {
                order_id: orderId,
                method: method
            };
            if (method === 'upi') {
                payload.vpa = vpa;
            } else {
                // Parse Expiry
                const [month, year] = cardData.expiry.split('/');
                payload.card = {
                    number: cardData.number,
                    expiry_month: month,
                    expiry_year: year,
                    cvv: cardData.cvv,
                    holder_name: cardData.name
                };
            }

            const res = await axios.post('http://localhost:8000/api/v1/payments/public', payload);
            setPaymentId(res.data.id);
            // Result is likely 'processing' or completed immediate if sync logic returned final
            if (res.data.status === 'success' || res.data.status === 'failed') {
                setPaymentStatus(res.data.status);
            } else {
                // Remain processing, polling effect will pick it up
            }
        } catch (err) {
            console.error("Payment creation failed", err);
            setPaymentStatus('failed');
            setErrorMessage(err.response?.data?.error?.description || "Payment initiation failed");
        }
    };

    const retry = () => {
        setPaymentStatus('idle');
        setErrorMessage('');
    };

    if (loading) return <div>Loading...</div>;
    if (!order) return <div>Invalid Order</div>;

    return (
        <div data-test-id="checkout-container" style={{ maxWidth: '500px', margin: 'auto', padding: '20px' }}>
            {/* Order Summary */}
            <div data-test-id="order-summary" style={{ borderBottom: '1px solid #ccc', paddingBottom: '20px', marginBottom: '20px' }}>
                <h2>Complete Payment</h2>
                <div>
                    <span>Amount: </span>
                    <span data-test-id="order-amount">₹{(order.amount / 100).toFixed(2)}</span>
                </div>
                <div>
                    <span>Order ID: </span>
                    <span data-test-id="order-id">{order.id}</span>
                </div>
            </div>

            {/* Payment Method Selection - Hide if processing or done */}
            {paymentStatus === 'idle' && (
                <>
                    <div data-test-id="payment-methods" style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                        <button
                            data-test-id="method-upi"
                            data-method="upi"
                            onClick={() => setMethod('upi')}
                            style={{ flex: 1, padding: '10px', background: method === 'upi' ? '#ddd' : '#fff' }}
                        >
                            UPI
                        </button>
                        <button
                            data-test-id="method-card"
                            data-method="card"
                            onClick={() => setMethod('card')}
                            style={{ flex: 1, padding: '10px', background: method === 'card' ? '#ddd' : '#fff' }}
                        >
                            Card
                        </button>
                    </div>

                    {/* UPI Form */}
                    {method === 'upi' && (
                        <form data-test-id="upi-form" onSubmit={handlePayment}>
                            <div style={{ marginBottom: '10px' }}>
                                <input
                                    data-test-id="vpa-input"
                                    placeholder="username@bank"
                                    type="text"
                                    value={vpa}
                                    onChange={e => setVpa(e.target.value)}
                                    style={{ width: '100%', padding: '8px' }}
                                    required
                                />
                            </div>
                            <button data-test-id="pay-button" type="submit" style={{ width: '100%', padding: '10px', background: 'blue', color: 'white' }}>
                                Pay ₹{(order.amount / 100).toFixed(2)}
                            </button>
                        </form>
                    )}

                    {/* Card Form */}
                    {method === 'card' && (
                        <form data-test-id="card-form" onSubmit={handlePayment}>
                            <input
                                data-test-id="card-number-input"
                                placeholder="Card Number"
                                type="text"
                                value={cardData.number}
                                onChange={e => setCardData({ ...cardData, number: e.target.value })}
                                style={{ display: 'block', width: '100%', padding: '8px', marginBottom: '10px' }}
                                required
                            />
                            <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                                <input
                                    data-test-id="expiry-input"
                                    placeholder="MM/YY"
                                    type="text"
                                    value={cardData.expiry}
                                    onChange={e => setCardData({ ...cardData, expiry: e.target.value })}
                                    style={{ flex: 1, padding: '8px' }}
                                    required
                                />
                                <input
                                    data-test-id="cvv-input"
                                    placeholder="CVV"
                                    type="text"
                                    value={cardData.cvv}
                                    onChange={e => setCardData({ ...cardData, cvv: e.target.value })}
                                    style={{ flex: 1, padding: '8px' }}
                                    required
                                />
                            </div>
                            <input
                                data-test-id="cardholder-name-input"
                                placeholder="Name on Card"
                                type="text"
                                value={cardData.name}
                                onChange={e => setCardData({ ...cardData, name: e.target.value })}
                                style={{ display: 'block', width: '100%', padding: '8px', marginBottom: '10px' }}
                                required
                            />
                            <button data-test-id="pay-button" type="submit" style={{ width: '100%', padding: '10px', background: 'blue', color: 'white' }}>
                                Pay ₹{(order.amount / 100).toFixed(2)}
                            </button>
                        </form>
                    )}
                </>
            )}

            {/* Processing State */}
            {paymentStatus === 'processing' && (
                <div data-test-id="processing-state" style={{ textAlign: 'center', padding: '20px' }}>
                    <div className="spinner" style={{ border: '4px solid #f3f3f3', borderTop: '4px solid #3498db', borderRadius: '50%', width: '30px', height: '30px', animation: 'spin 1s linear infinite', margin: 'auto' }}></div>
                    <span data-test-id="processing-message" style={{ display: 'block', marginTop: '10px' }}>
                        Processing payment...
                    </span>
                    <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
                </div>
            )}

            {/* Success State */}
            {paymentStatus === 'success' && (
                <div data-test-id="success-state" style={{ textAlign: 'center', padding: '20px', color: 'green' }}>
                    <h2>Payment Successful!</h2>
                    <div>
                        <span>Payment ID: </span>
                        <span data-test-id="payment-id">{paymentId}</span>
                    </div>
                    <span data-test-id="success-message">
                        Your payment has been processed successfully
                    </span>
                </div>
            )}

            {/* Error State */}
            {paymentStatus === 'failed' && (
                <div data-test-id="error-state" style={{ textAlign: 'center', padding: '20px', color: 'red' }}>
                    <h2>Payment Failed</h2>
                    <span data-test-id="error-message">
                        {errorMessage || "Payment could not be processed"}
                    </span>
                    <button data-test-id="retry-button" onClick={retry} style={{ display: 'block', margin: '20px auto', padding: '10px' }}>Try Again</button>
                </div>
            )}
        </div>
    );
};

export default Checkout;
