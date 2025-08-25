const fetch = require('node-fetch');

const BASE_URL = 'http://localhost:4000';

async function testAuthFinal() {
  try {
    console.log('🔐 Testing Authentication with proper password...\n');

    // Create a user with a strong password
    console.log('1. Creating user with strong password...');
    const registerResponse = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'finaltest@example.com',
        username: 'finaltest',
        password: 'TestPassword123!',
        confirmPassword: 'TestPassword123!'
      })
    });

    let authData;
    const registerText = await registerResponse.text();
    
    try {
      authData = JSON.parse(registerText);
    } catch (e) {
      console.error('Failed to parse register response:', registerText);
      return;
    }

    if (!registerResponse.ok) {
      console.log('Registration failed, trying login:', authData);
      
      // Try login
      const loginResponse = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'finaltest@example.com',
          password: 'TestPassword123!'
        })
      });

      const loginText = await loginResponse.text();
      try {
        authData = JSON.parse(loginText);
      } catch (e) {
        console.error('Failed to parse login response:', loginText);
        return;
      }

      if (!loginResponse.ok) {
        console.error('❌ Both registration and login failed:', authData);
        return;
      }
    }

    console.log('✅ Authentication successful');
    console.log('User ID:', authData.data.user.id);
    console.log('Access Token present:', !!authData.data.accessToken);

    // Test the /me/stats endpoint
    console.log('\n2. Testing /api/users/me/stats endpoint...');
    const statsResponse = await fetch(`${BASE_URL}/api/users/me/stats`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authData.data.accessToken}`,
        'Content-Type': 'application/json',
      }
    });

    const statsText = await statsResponse.text();
    console.log('Stats response status:', statsResponse.status);
    
    if (statsResponse.ok) {
      console.log('✅ Stats endpoint successful!');
      const statsData = JSON.parse(statsText);
      console.log('Stats data:', JSON.stringify(statsData, null, 2));
    } else {
      console.error('❌ Stats endpoint failed');
      console.error('Status:', statsResponse.status);
      console.error('Response:', statsText);
      
      // Try to parse as JSON for better error info
      try {
        const errorData = JSON.parse(statsText);
        console.error('Error details:', errorData);
      } catch (e) {
        console.error('Raw response:', statsText);
      }
    }

    // Test the /me endpoint as well
    console.log('\n3. Testing /api/users/me endpoint...');
    const meResponse = await fetch(`${BASE_URL}/api/users/me`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authData.data.accessToken}`,
        'Content-Type': 'application/json',
      }
    });

    const meText = await meResponse.text();
    console.log('Me response status:', meResponse.status);
    
    if (meResponse.ok) {
      console.log('✅ Me endpoint successful!');
      const meData = JSON.parse(meText);
      console.log('User data:', JSON.stringify(meData, null, 2));
    } else {
      console.error('❌ Me endpoint failed');
      console.error('Response:', meText);
    }

  } catch (error) {
    console.error('Test failed:', error.message);
    console.error('Stack:', error.stack);
  }
}

testAuthFinal();