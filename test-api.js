const fetch = require('node-fetch');

async function testAPI() {
  try {
    console.log('🔍 Testing API endpoint...\n');
    
    const response = await fetch('http://localhost:4000/api/content', {
      headers: {
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWV1OW5pNGUwMDAwZWxyeGM1NTlycHJuIiwiZW1haWwiOiJhZG1pbkByZWFkZXJhLmNvbSIsInJvbGUiOiJBRE1JTiIsImlhdCI6MTc1NjMxNzA5MSwiZXhwIjoxNzU2MzIwNjkxfQ.example'
      }
    });
    
    console.log('Status:', response.status);
    console.log('Headers:', response.headers.raw());
    
    const data = await response.json();
    console.log('\nResponse:', JSON.stringify(data, null, 2));
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

testAPI();