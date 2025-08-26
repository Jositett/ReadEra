// Using built-in fetch (Node.js 18+)

const API_BASE = 'http://localhost:4000';

async function testModernAuth() {
  console.log('🧪 Testing Modern Authentication System\n');

  try {
    // Test 1: Health Check
    console.log('1. Testing health endpoint...');
    const healthResponse = await fetch(`${API_BASE}/health`);
    const healthData = await healthResponse.json();
    console.log('✅ Health check:', healthData.message);

    // Test 2: Register new user
    console.log('\n2. Testing user registration...');
    const registerData = {
      email: `test${Date.now()}@example.com`,
      username: `testuser${Date.now()}`,
      password: 'TestPassword123!',
      confirmPassword: 'TestPassword123!'
    };

    const registerResponse = await fetch(`${API_BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(registerData)
    });

    if (registerResponse.ok) {
      const registerResult = await registerResponse.json();
      console.log('✅ Registration successful');
      console.log('   User ID:', registerResult.data.user.id);
      console.log('   Access Token Length:', registerResult.data.accessToken.length);
      console.log('   Refresh Token Length:', registerResult.data.refreshToken.length);

      const { accessToken, refreshToken } = registerResult.data;

      // Test 3: Login with credentials
      console.log('\n3. Testing login...');
      const loginResponse = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: registerData.email,
          password: registerData.password
        })
      });

      if (loginResponse.ok) {
        const loginResult = await loginResponse.json();
        console.log('✅ Login successful');
        console.log('   User:', loginResult.data.user.email);

        // Test 4: Access protected route
        console.log('\n4. Testing protected route (/me)...');
        const meResponse = await fetch(`${API_BASE}/api/auth/me`, {
          headers: { 'Authorization': `Bearer ${accessToken}` }
        });

        if (meResponse.ok) {
          const meResult = await meResponse.json();
          console.log('✅ Protected route access successful');
          console.log('   User profile:', meResult.data.username);
        } else {
          console.log('❌ Protected route failed:', await meResponse.text());
        }

        // Test 5: Token refresh
        console.log('\n5. Testing token refresh...');
        const refreshResponse = await fetch(`${API_BASE}/api/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken })
        });

        if (refreshResponse.ok) {
          const refreshResult = await refreshResponse.json();
          console.log('✅ Token refresh successful');
          console.log('   New token length:', refreshResult.data.accessToken.length);
        } else {
          console.log('❌ Token refresh failed:', await refreshResponse.text());
        }

        // Test 6: OAuth endpoint
        console.log('\n6. Testing OAuth endpoint...');
        const oauthResponse = await fetch(`${API_BASE}/api/auth/oauth`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: `oauth${Date.now()}@example.com`,
            name: 'OAuth Test User',
            image: 'https://example.com/avatar.jpg',
            provider: 'google'
          })
        });

        if (oauthResponse.ok) {
          const oauthResult = await oauthResponse.json();
          console.log('✅ OAuth endpoint successful');
          console.log('   OAuth user:', oauthResult.data.user.email);
        } else {
          console.log('❌ OAuth endpoint failed:', await oauthResponse.text());
        }

        // Test 7: Logout
        console.log('\n7. Testing logout...');
        const logoutResponse = await fetch(`${API_BASE}/api/auth/logout`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${accessToken}` }
        });

        if (logoutResponse.ok) {
          const logoutResult = await logoutResponse.json();
          console.log('✅ Logout successful:', logoutResult.message);
        } else {
          console.log('❌ Logout failed:', await logoutResponse.text());
        }

      } else {
        console.log('❌ Login failed:', await loginResponse.text());
      }

    } else {
      console.log('❌ Registration failed:', await registerResponse.text());
    }

    // Test 8: Rate limiting (optional)
    console.log('\n8. Testing rate limiting...');
    const rateLimitPromises = [];
    for (let i = 0; i < 10; i++) {
      rateLimitPromises.push(
        fetch(`${API_BASE}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: 'nonexistent@example.com',
            password: 'wrongpassword'
          })
        })
      );
    }

    const rateLimitResults = await Promise.all(rateLimitPromises);
    const rateLimited = rateLimitResults.some(r => r.status === 429);
    
    if (rateLimited) {
      console.log('✅ Rate limiting is working');
    } else {
      console.log('⚠️  Rate limiting may not be configured properly');
    }

    console.log('\n🎉 Modern Authentication System Test Complete!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testModernAuth();