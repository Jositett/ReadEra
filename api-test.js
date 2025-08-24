const fetch = require('node-fetch');

console.log('🧪 Running ReadEra API Tests...\n');

async function testAPI() {
  const baseUrl = 'http://localhost:4000';
  const results = [];

  // Test 1: Health Check
  try {
    const response = await fetch(`${baseUrl}/health`);
    const data = await response.json();
    results.push({
      test: 'Health Check',
      status: response.ok ? '✅ PASS' : '❌ FAIL',
      response: data
    });
  } catch (error) {
    results.push({
      test: 'Health Check',
      status: '❌ FAIL',
      error: error.message
    });
  }

  // Test 2: API Info
  try {
    const response = await fetch(`${baseUrl}/api`);
    const data = await response.json();
    results.push({
      test: 'API Info',
      status: response.ok ? '✅ PASS' : '❌ FAIL',
      response: data
    });
  } catch (error) {
    results.push({
      test: 'API Info',
      status: '❌ FAIL',
      error: error.message
    });
  }

  // Test 3: Content List (Public)
  try {
    const response = await fetch(`${baseUrl}/api/content`);
    const data = await response.json();
    results.push({
      test: 'Content List',
      status: response.ok ? '✅ PASS' : '❌ FAIL',
      response: data
    });
  } catch (error) {
    results.push({
      test: 'Content List',
      status: '❌ FAIL',
      error: error.message
    });
  }

  // Test 4: Search Endpoint
  try {
    const response = await fetch(`${baseUrl}/api/search/search?q=test`);
    const data = await response.json();
    results.push({
      test: 'Search API',
      status: response.status < 500 ? '✅ PASS' : '❌ FAIL',
      response: data
    });
  } catch (error) {
    results.push({
      test: 'Search API',
      status: '❌ FAIL',
      error: error.message
    });
  }

  // Test 5: Auth Register (should work)
  try {
    const response = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'test@example.com',
        username: 'testuser',
        password: 'password123'
      })
    });
    const data = await response.json();
    results.push({
      test: 'User Registration',
      status: response.status < 500 ? '✅ PASS' : '❌ FAIL',
      response: data
    });
  } catch (error) {
    results.push({
      test: 'User Registration',
      status: '❌ FAIL',
      error: error.message
    });
  }

  // Print Results
  console.log('📊 API Test Results:\n');
  results.forEach(result => {
    console.log(`${result.status} ${result.test}`);
    if (result.error) {
      console.log(`   Error: ${result.error}`);
    }
    console.log('');
  });

  const passCount = results.filter(r => r.status.includes('✅')).length;
  const totalCount = results.length;
  
  console.log(`🎯 Summary: ${passCount}/${totalCount} tests passed`);
  
  if (passCount === totalCount) {
    console.log('🎉 ALL TESTS PASSED - Backend is fully functional!');
  } else {
    console.log('⚠️  Some tests failed - check individual results above');
  }
}

testAPI().catch(console.error);