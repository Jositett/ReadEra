const fetch = require('node-fetch');

const BASE_URL = 'http://localhost:4000';

async function testAuth() {
  try {
    console.log('🔐 Testing Authentication Flow...\n');

    // Step 1: Register a test user
    console.log('1. Registering test user...');
    const registerResponse = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'test@example.com',
        username: 'testuser',
        password: 'testpassword123',
        confirmPassword: 'testpassword123'
      })
    });

    let registerData;
    try {
      registerData = await registerResponse.json();
    } catch (e) {
      console.error('Failed to parse register response:', await registerResponse.text());
      return;
    }

    if (!registerResponse.ok) {
      console.log('Registration failed (might already exist):', registerData);
      
      // Try login instead
      console.log('\n2. Trying login instead...');
      const loginResponse = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'testpassword123'
        })
      });

      const loginData = await loginResponse.json();
      if (!loginResponse.ok) {
        console.error('Login failed:', loginData);
        return;
      }

      registerData = loginData;
    }

    console.log('✅ Authentication successful');
    console.log('User ID:', registerData.data.user.id);
    console.log('Access Token:', registerData.data.accessToken ? 'Present' : 'Missing');

    // Step 2: Test the /me/stats endpoint
    console.log('\n3. Testing /api/users/me/stats endpoint...');
    const statsResponse = await fetch(`${BASE_URL}/api/users/me/stats`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${registerData.data.accessToken}`,
        'Content-Type': 'application/json',
      }
    });

    const statsData = await statsResponse.json();
    
    if (statsResponse.ok) {
      console.log('✅ Stats endpoint successful');
      console.log('Stats data:', JSON.stringify(statsData, null, 2));
    } else {
      console.error('❌ Stats endpoint failed');
      console.error('Status:', statsResponse.status);
      console.error('Response:', statsData);
    }

    // Step 3: Test the /me endpoint
    console.log('\n4. Testing /api/users/me endpoint...');
    const meResponse = await fetch(`${BASE_URL}/api/users/me`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${registerData.data.accessToken}`,
        'Content-Type': 'application/json',
      }
    });

    const meData = await meResponse.json();
    
    if (meResponse.ok) {
      console.log('✅ Me endpoint successful');
      console.log('User data:', JSON.stringify(meData, null, 2));
    } else {
      console.error('❌ Me endpoint failed');
      console.error('Status:', meResponse.status);
      console.error('Response:', meData);
    }

  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

testAuth();