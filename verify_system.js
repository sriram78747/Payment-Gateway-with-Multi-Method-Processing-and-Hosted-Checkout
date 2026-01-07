const http = require('http');

// Simple fetch wrapper since Node 18 supports fetch global, but to be safe effectively in all envs, or use http.
// Wait, user environment is Windows, likely new Node. I'll use built-in fetch if available, else http.
// Actually, I'll use a simple helper using 'http' module to avoid dependency issues on host.
// But better yet, I will use the 'axios' from the 'backend' folder if I can.
// Let's try to require it from local path.

const BASE_URL = 'http://localhost:8000';
const API_KEY = 'key_test_abc123';
const API_SECRET = 'secret_test_xyz789';

const doRequest = (path, method, body, headers = {}) => {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 8000,
            path: path,
            method: method,
            headers: {
                'Content-Type': 'application/json',
                ...headers
            }
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const json = data ? JSON.parse(data) : {};
                    resolve({ status: res.statusCode, data: json });
                } catch (e) {
                    resolve({ status: res.statusCode, data: data });
                }
            });
        });

        req.on('error', (e) => reject(e));
        if (body) req.write(JSON.stringify(body));
        req.end();
    });
};

async function runTests() {
    console.log('Starting System Verification...\n');

    try {
        // 1. Health Check
        console.log('[1/7] Testing Health...');
        const health = await doRequest('/health', 'GET');
        if (health.status === 200 && health.data.status === 'healthy' && health.data.database === 'connected') {
            console.log('✅ Health Check Passed');
        } else {
            console.error('❌ Health Check Failed', health);
        }

        // 2. Auth Check (Seeded Merchant)
        console.log('\n[2/7] Testing Auth & Seeding...');
        const testMerch = await doRequest('/api/v1/test/merchant', 'GET');
        if (testMerch.status === 200 && testMerch.data.email === 'test@example.com') {
            console.log('✅ Test Merchant Seeded');
        } else {
            console.error('❌ Test Merchant Missing');
        }

        // 3. Create Order
        console.log('\n[3/7] Creating Order...');
        const orderPayload = {
            amount: 50000,
            currency: "INR",
            receipt: "receipt_test_01",
            notes: { desc: "Test Order" }
        };
        const order = await doRequest('/api/v1/orders', 'POST', orderPayload, {
            'X-Api-Key': API_KEY,
            'X-Api-Secret': API_SECRET
        });

        let orderId = '';
        if (order.status === 201 && order.data.id.startsWith('order_')) {
            orderId = order.data.id;
            console.log(`✅ Order Created: ${orderId}`);
        } else {
            console.error('❌ Order Creation Failed', order);
            return;
        }

        // 4. Verify Order Retrieval
        const fetchedOrder = await doRequest(`/api/v1/orders/${orderId}`, 'GET', null, {
            'X-Api-Key': API_KEY, // Test Missing Secret Logic if desired, but let's test success
            'X-Api-Secret': API_SECRET
        });
        if (fetchedOrder.status === 200 && fetchedOrder.data.amount === 50000) {
            console.log('✅ Order Retrieval Verified');
        } else {
            console.error('❌ Order Retrieval Failed');
        }

        // 5. Test Validations (Failure Cases)
        console.log('\n[5/7] Testing Validation Logic...');

        // Bad Auth
        const badAuth = await doRequest('/api/v1/orders', 'POST', orderPayload, {
            'X-Api-Key': 'bad', 'X-Api-Secret': 'bad'
        });
        if (badAuth.status === 401) console.log('✅ Auth Validation Passed (401 on bad creds)');
        else console.error('❌ Auth Validation Failed', badAuth.status);

        // Bad VPA
        const badVpa = await doRequest('/api/v1/payments', 'POST', {
            order_id: orderId, method: 'upi', vpa: 'invalid_vpa'
        }, { 'X-Api-Key': API_KEY, 'X-Api-Secret': API_SECRET });
        if (badVpa.status === 400 && badVpa.data.error.code === 'INVALID_VPA') console.log('✅ VPA Validation Passed');
        else console.error('❌ VPA Validation Failed');

        // Bad Card (Luhn)
        const badCard = await doRequest('/api/v1/payments', 'POST', {
            order_id: orderId, method: 'card',
            card: { number: '4111111111111112', expiry_month: '12', expiry_year: '2030', cvv: '123', holder_name: 'Test' }
        }, { 'X-Api-Key': API_KEY, 'X-Api-Secret': API_SECRET });
        // 4111...1111 is valid luhn (Visa Test). 1112 should fail Luhn check or be close.
        if (badCard.status === 400 && badCard.data.error.code === 'INVALID_CARD') console.log('✅ Luhn Validation Passed');
        else console.error('❌ Luhn Validation Failed (Expected 400 INVALID_CARD)', badCard.data);

        // 6. Payment Processing (UPI Success)
        console.log('\n[6/7] Testing UPI Payment Flow (Simulated)...');
        // Force test mode headers if backend supports them directly or rely on env. 
        // Env is set to TEST_MODE=false in default, but I can assume random success.
        // Wait, verifying a "Wait 5s" call might timeout strict scripts.

        const payUpi = await doRequest('/api/v1/payments', 'POST', {
            order_id: orderId,
            method: 'upi',
            vpa: 'test@upi'
        }, { 'X-Api-Key': API_KEY, 'X-Api-Secret': API_SECRET });

        if (payUpi.status === 201 && payUpi.data.status) { // Could be 'processing' or 'success' depending on sync logic
            console.log(`✅ UPI Payment Initiated. Status: ${payUpi.data.status}`);
        } else {
            console.error('❌ UPI Payment Failed', payUpi);
        }

        // 7. Payment Processing (Card Success)
        console.log('\n[7/7] Testing Card Payment Flow...');
        const payCard = await doRequest('/api/v1/payments', 'POST', {
            order_id: orderId,
            method: 'card',
            card: {
                number: '4111111111111111', // Visa, Valid Luhn
                expiry_month: '12',
                expiry_year: '2030',
                cvv: '123',
                holder_name: 'John Doe'
            }
        }, { 'X-Api-Key': API_KEY, 'X-Api-Secret': API_SECRET });

        if (payCard.status === 201 && payCard.data.card_network === 'visa') {
            console.log(`✅ Card Payment Verified. Network Detected: ${payCard.data.card_network}. Status: ${payCard.data.status}`);
        } else {
            console.error('❌ Card Payment Failed or Network Check Failed', payCard.data);
        }

        console.log('\nSYS VERIFICATION COMPLETE.');

    } catch (e) {
        console.error('Test Script Error:', e);
    }
}

runTests();
