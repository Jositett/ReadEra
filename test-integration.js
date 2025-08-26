// Quick integration test

async function testIntegration() {
  console.log('🧪 Testing ReadEra Integration...\n');

  // Test 1: Backend Health Check
  try {
    const healthResponse = await fetch('http://localhost:4000/health');
    const healthData = await healthResponse.json();
    console.log('✅ Backend Health:', healthData.status);
  } catch (error) {
    console.log('❌ Backend Health Failed:', error.message);
    return;
  }

  // Test 2: User Registration
  try {
    const registerData = {
      email: `test${Date.now()}@example.com`,
      username: `testuser${Date.now()}`,
      password: 'TestPass123!',
      confirmPassword: 'TestPass123!'
    };

    const registerResponse = await fetch('http://localhost:4000/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(registerData)
    });

    if (registerResponse.ok) {
      const registerResult = await registerResponse.json();
      console.log('✅ Registration Success:', registerResult.data.user.email);
      
      // Test 3: User Login
      const loginResponse = await fetch('http://localhost:4000/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: registerData.email,
          password: registerData.password
        })
      });

      if (loginResponse.ok) {
        const loginResult = await loginResponse.json();
        console.log('✅ Login Success:', loginResult.data.user.email);
        console.log('✅ JWT Token Generated:', loginResult.data.accessToken ? 'Yes' : 'No');
        
        // Test 4: Protected Route Access
        const statsResponse = await fetch('http://localhost:4000/api/users/me/stats', {
          headers: { 'Authorization': `Bearer ${loginResult.data.accessToken}` }
        });

        if (statsResponse.ok) {
          const statsData = await statsResponse.json();
          console.log('✅ Protected Route Access: Success');
          console.log('✅ User Stats Retrieved:', Object.keys(statsData.stats || {}).length > 0 ? 'Yes' : 'No');
        } else {
          console.log('❌ Protected Route Failed:', statsResponse.status);
        }
      } else {
        console.log('❌ Login Failed:', loginResponse.status);
      }
    } else {
      const error = await registerResponse.json();
      console.log('❌ Registration Failed:', error.message);
    }
  } catch (error) {
    console.log('❌ Integration Test Failed:', error.message);
  }

  console.log('\n🎉 Integration Test Complete!');
}

testIntegration();