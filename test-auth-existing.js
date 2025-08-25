const fetch = require('node-fetch');

const BASE_URL = 'http://localhost:4000';

async function testAuthWithExistingUser() {
  try {
    console.log('🔐 Testing Authentication with existing user...\n');

    // Test with the existing test user
    console.log('1. Logging in with existing test user...');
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

    const loginText = await loginResponse.text();
    console.log('Login response status:', loginResponse.status);
    console.log('Login response:', loginText);

    let loginData;
    try {
      loginData = JSON.parse(loginText);
    } catch (e) {
      console.error('Failed to parse login response as JSON');
      return;
    }

    if (!loginResponse.ok) {
      console.error('❌ Login failed:', loginData);
      
      // Try creating a new user with a different email
      console.log('\n2. Creating a new test user...');
      const registerResponse = await fetch(`${BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'newtest@example.com',
          username: 'newtest',
          password: 'testpassword123',
          confirmPassword: 'testpassword123'
        })
      });

      const registerData = await registerResponse.json();
      if (!registerResponse.ok) {
        console.error('❌ Registration failed:', registerData);
        return;
      }
      
      loginData = registerData;
      console.log('✅ New user created successfully');
    } else {
      console.log('✅ Login successful');
    }

    console.log('User ID:', loginData.data.user.id);
    console.log('Access Token:', loginData.data.accessToken ? 'Present' : 'Missing');

    // Test the /me/stats endpoint
    console.log('\n3. Testing /api/users/me/stats endpoint...');
    const statsResponse = await fetch(`${BASE_URL}/api/users/me/stats`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${loginData.data.accessToken}`,
        'Content-Type': 'application/json',
      }
    });

    const statsText = await statsResponse.text();
    console.log('Stats response status:', statsResponse.status);
    console.log('Stats response:', statsText);

    let statsData;
    try {
      statsData = JSON.parse(statsText);
    } catch (e) {
      console.error('Failed to parse stats response as JSON');
      return;
    }
    
    if (statsResponse.ok) {
      console.log('✅ Stats endpoint successful');
      console.log('Stats data:', JSON.stringify(statsData, null, 2));
    } else {
      console.error('❌ Stats endpoint failed');
      console.error('Response:', statsData);
    }

  } catch (error) {
    console.error('Test failed:', error.message);
    console.error('Stack:', error.stack);
  }
}

testAuthWithExistingUser();