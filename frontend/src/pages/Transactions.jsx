import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const Transactions = () => {
    const [transactions, setTransactions] = useState([]);
    const apiKey = localStorage.getItem('api_key');
    const apiSecret = localStorage.getItem('api_secret');

    useEffect(() => {
        const fetchTransactions = async () => {
            try {
                const response = await axios.get('http://localhost:8000/api/v1/payments', {
                    headers: {
                        'X-Api-Key': apiKey,
                        'X-Api-Secret': apiSecret
                    }
                });
                setTransactions(response.data);
            } catch (err) {
                console.error('Failed to fetch transactions', err);
            }
        };

        if (apiKey) fetchTransactions();
    }, [apiKey, apiSecret]);

    return (
        <div style={{ padding: '2rem' }}>
            <h1>Transactions</h1>
            <nav style={{ marginBottom: '2rem' }}>
                <Link to="/dashboard">Home</Link> | <Link to="/dashboard/transactions">Transactions</Link>
            </nav>

            <table data-test-id="transactions-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                    <tr style={{ borderBottom: '2px solid #ccc', textAlign: 'left' }}>
                        <th style={{ padding: '0.5rem' }}>Payment ID</th>
                        <th style={{ padding: '0.5rem' }}>Order ID</th>
                        <th style={{ padding: '0.5rem' }}>Amount</th>
                        <th style={{ padding: '0.5rem' }}>Method</th>
                        <th style={{ padding: '0.5rem' }}>Status</th>
                        <th style={{ padding: '0.5rem' }}>Created</th>
                    </tr>
                </thead>
                <tbody>
                    {transactions.map(tx => (
                        <tr
                            key={tx.id}
                            data-test-id="transaction-row"
                            data-payment-id={tx.id}
                            style={{ borderBottom: '1px solid #eee' }}
                        >
                            <td data-test-id="payment-id" style={{ padding: '0.5rem' }}>{tx.id}</td>
                            <td data-test-id="order-id" style={{ padding: '0.5rem' }}>{tx.order_id}</td>
                            <td data-test-id="amount" style={{ padding: '0.5rem' }}>{tx.amount}</td>
                            <td data-test-id="method" style={{ padding: '0.5rem' }}>{tx.method}</td>
                            <td data-test-id="status" style={{ padding: '0.5rem' }}>{tx.status}</td>
                            <td data-test-id="created-at" style={{ padding: '0.5rem' }}>{tx.created_at}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default Transactions;
