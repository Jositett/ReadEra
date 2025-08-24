const fetch = require('node-fetch');

async function detailedTest() {
  const baseUrl = 'http://localhost:4000';
  
  console.log('🔍 Detailed API Testing...\n');

  // Test Health endpoint
  try {
    console.log('Testing /health...');
    const response = await fetch(`${baseUrl}/health`);
    console.log('Status:', response.status);
    const text = await response.text();
    console.log('Response:', text);
  } catch (error) {
    console.log('Health Error:', error.message);
  }

  console.log('\n---\n');

  // Test API endpoint
  try {
    console.log('Testing /api...');
    const response = await fetch(`${baseUrl}/api`);
    console.log('Status:', response.status);
    const text = await response.text();
    console.log('Response:', text);
  } catch (error) {
    console.log('API Error:', error.message);
  }

  console.log('\n---\n');

  // Test Content endpoint
  try {
    console.log('Testing /api/content...');
    const response = await fetch(`${baseUrl}/api/content`);
    console.log('Status:', response.status);
    const text = await response.text();
    console.log('Response:', text.substring(0, 200));
  } catch (error) {
    console.log('Content Error:', error.message);
  }
}

detailedTest().catch(console.error);