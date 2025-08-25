const jwt = require('jsonwebtoken');
const http = require('http');

// Test authentication endpoint directly
const JWT_SECRET = process.env.JWT_SECRET || 'dev-super-secret-jwt-key-change-in-production';

console.log('🔍 Testing Authentication Endpoint');
console.log('=====================================');

// 1. Create a valid JWT token
const testPayload = {
  id: 'test-user-123',
  email: 'test@example.com',
  role: 'USER'
};

const token = jwt.sign(testPayload, JWT_SECRET, {
  expiresIn: '1h',
  issuer: 'readera',
  audience: 'readera-users'
});

console.log('✅ Generated test token');
console.log('Token length:', token.length);

// 2. Make request to protected endpoint
const makeRequest = (endpoint, authToken = null) => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 4000,
      path: endpoint,
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    };

    if (authToken) {
      options.headers.Authorization = `Bearer ${authToken}`;
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          const response = {
            statusCode: res.statusCode,
            headers: res.headers,
            body: data ? JSON.parse(data) : null
          };
          resolve(response);
        } catch (err) {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: data,
            parseError: err.message
          });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.end();
  });
};

async function testEndpoints() {
  try {
    // Test 1: Request without authentication
    console.log('\n1. Testing without authentication...');
    const noAuthResponse = await makeRequest('/api/users/me');
    console.log('Status:', noAuthResponse.statusCode);
    console.log('Response:', noAuthResponse.body);

    // Test 2: Request with valid authentication
    console.log('\n2. Testing with valid authentication...');
    const authResponse = await makeRequest('/api/users/me', token);
    console.log('Status:', authResponse.statusCode);
    console.log('Response:', authResponse.body);

    // Test 3: Test health endpoint (no auth required)
    console.log('\n3. Testing health endpoint (no auth)...');
    const healthResponse = await makeRequest('/health');
    console.log('Status:', healthResponse.statusCode);
    console.log('Response:', healthResponse.body);

    // Test 4: Test users/me/stats endpoint (requires auth)
    console.log('\n4. Testing users/me/stats endpoint...');
    const statsResponse = await makeRequest('/api/users/me/stats', token);
    console.log('Status:', statsResponse.statusCode);
    console.log('Response:', statsResponse.body);

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testEndpoints().then(() => {
  console.log('\n=====================================');
  console.log('🔍 Authentication Endpoint Test Complete');
  console.log('=====================================');
});