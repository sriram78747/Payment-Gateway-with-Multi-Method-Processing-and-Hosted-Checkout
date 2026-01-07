import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const navigate = useNavigate();

    const handleLogin = (e) => {
        e.preventDefault();
        // Mock Login Logic
        if (email === 'test@example.com') {
            // Store keys in localStorage for Dashboard to use/display
            localStorage.setItem('merchant_email', email);
            localStorage.setItem('api_key', 'key_test_abc123');
            localStorage.setItem('api_secret', 'secret_test_xyz789');
            navigate('/dashboard');
        } else {
            alert('Invalid credentials. Use test@example.com');
        }
    };

    return (
        <div style={{ padding: '2rem', maxWidth: '400px', margin: 'auto' }}>
            <h1>Login</h1>
            <form data-test-id="login-form" onSubmit={handleLogin}>
                <div style={{ marginBottom: '1rem' }}>
                    <input
                        data-test-id="email-input"
                        type="email"
                        placeholder="Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        style={{ width: '100%', padding: '0.5rem' }}
                        required
                    />
                </div>
                <div style={{ marginBottom: '1rem' }}>
                    <input
                        data-test-id="password-input"
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        style={{ width: '100%', padding: '0.5rem' }}
                        required
                    />
                </div>
                <button
                    data-test-id="login-button"
                    type="submit"
                    style={{ padding: '0.5rem 1rem', cursor: 'pointer' }}
                >
                    Login
                </button>
            </form>
        </div>
    );
};

export default Login;
