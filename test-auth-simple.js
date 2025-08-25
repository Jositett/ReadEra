const fetch = require('node-fetch');

const BASE_URL = 'http://localhost:4000';

async function testAuthSimple() {
  try {
    console.log('🔐 Testing Authentication with generated password...\n');

    // Use a password that meets all requirements
    const strongPassword = 'MyStr0ng!P@ssw0rd';
    
    console.log('1. Creating user with strong password...');
    const registerResponse = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'authtest@example.com',
        username: 'authtest',
        password: strongPassword,
        confirmPassword: strongPassword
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
          email: 'authtest@example.com',
          password: strongPassword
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
      console.log('✅ SUCCESS! Stats endpoint is working!');
      const statsData = JSON.parse(statsText);
      console.log('Stats data:', JSON.stringify(statsData, null, 2));
    } else {
      console.error('❌ Stats endpoint still failing');
      console.error('Status:', statsResponse.status);
      console.error('Response:', statsText);
    }

  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

testAuthSimple();