import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const Dashboard = () => {
    const [stats, setStats] = useState({
        totalTransactions: 0,
        totalAmount: 0,
        successRate: '0%'
    });
    const apiKey = localStorage.getItem('api_key');
    const apiSecret = localStorage.getItem('api_secret');

    useEffect(() => {
        const fetchStats = async () => {
            try {
                // Fetch all payments to calculate stats
                // In prod, use a dedicated stats endpoint
                const response = await axios.get('http://localhost:8000/api/v1/payments', {
                    headers: {
                        'X-Api-Key': apiKey,
                        'X-Api-Secret': apiSecret
                    }
                });

                const payments = response.data;
                const total = payments.length;
                const success = payments.filter(p => p.status === 'success');
                const amount = success.reduce((sum, p) => sum + p.amount, 0);
                const rate = total > 0 ? ((success.length / total) * 100).toFixed(0) : 0;

                setStats({
                    totalTransactions: total,
                    totalAmount: amount, // In Paise
                    successRate: `${rate}%`
                });

            } catch (err) {
                console.error('Failed to fetch stats', err);
            }
        };

        if (apiKey) fetchStats();
    }, [apiKey, apiSecret]);

    // Format amount (Paise to Rupee)
    const formatCurrency = (paise) => {
        return `₹${(paise / 100).toLocaleString('en-IN')}`;
    };

    return (
        <div data-test-id="dashboard" style={{ padding: '2rem' }}>
            <h1>Dashboard</h1>
            <nav style={{ marginBottom: '2rem' }}>
                <Link to="/dashboard">Home</Link> | <Link to="/dashboard/transactions">Transactions</Link>
            </nav>

            <div data-test-id="api-credentials" style={{ border: '1px solid #ccc', padding: '1rem', marginBottom: '2rem' }}>
                <h3>API Credentials</h3>
                <div style={{ marginBottom: '0.5rem' }}>
                    <label style={{ fontWeight: 'bold', marginRight: '1rem' }}>API Key:</label>
                    <span data-test-id="api-key">{apiKey || 'Not Logged In'}</span>
                </div>
                <div>
                    <label style={{ fontWeight: 'bold', marginRight: '1rem' }}>API Secret:</label>
                    <span data-test-id="api-secret">{apiSecret || 'Not Logged In'}</span>
                </div>
            </div>

            <div data-test-id="stats-container" style={{ display: 'flex', gap: '2rem' }}>
                <div style={{ border: '1px solid #eee', padding: '1rem', borderRadius: '8px' }}>
                    <h4>Total Transactions</h4>
                    <div data-test-id="total-transactions" style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                        {stats.totalTransactions}
                    </div>
                </div>
                <div style={{ border: '1px solid #eee', padding: '1rem', borderRadius: '8px' }}>
                    <h4>Total Volume</h4>
                    <div data-test-id="total-amount" style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                        {formatCurrency(stats.totalAmount)}
                    </div>
                </div>
                <div style={{ border: '1px solid #eee', padding: '1rem', borderRadius: '8px' }}>
                    <h4>Success Rate</h4>
                    <div data-test-id="success-rate" style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                        {stats.successRate}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
