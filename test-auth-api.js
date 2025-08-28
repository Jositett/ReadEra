const fetch = require('node-fetch');

async function testAuthAPI() {
  try {
    console.log('🔍 Testing authenticated API endpoint...\n');
    
    // First login to get a real token
    const loginResponse = await fetch('http://localhost:4000/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: 'admin@readera.com',
        password: 'AdminPassword123!'
      })
    });
    
    const loginData = await loginResponse.json();
    console.log('Login status:', loginResponse.status);
    
    if (!loginData.success) {
      console.log('Login failed:', loginData);
      return;
    }
    
    const token = loginData.data.accessToken;
    console.log('Got token:', token.substring(0, 20) + '...\n');
    
    // Now test the content API with the real token
    const response = await fetch('http://localhost:4000/api/content', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('Content API status:', response.status);
    
    const data = await response.json();
    console.log('Total content items:', data.content?.length || 0);
    
    if (data.content) {
      data.content.forEach((item, index) => {
        console.log(`${index + 1}. "${item.title}" (${item.contentType}) - ${item.status}`);
      });
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

testAuthAPI();