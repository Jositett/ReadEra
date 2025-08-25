// Debug middleware registration
const http = require('http');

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

async function testMiddleware() {
  console.log('🔍 Testing middleware execution...');

  try {
    // Test if middleware is even being called by checking logs
    console.log('\n1. Testing /api/users/me/stats (should trigger auth middleware)...');
    const response = await makeRequest('/api/users/me/stats');
    console.log('Status:', response.statusCode);
    console.log('Response:', response.body);

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testMiddleware().then(() => {
  console.log('\n🔍 Middleware Debug Test Complete');
});