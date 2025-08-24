const { spawn } = require('child_process');

console.log('🧪 Starting ReadEra Backend Test Suite...\n');

// Start the server
const server = spawn('npm', ['run', 'dev'], {
  stdio: 'pipe',
  shell: true
});

let serverReady = false;
let testResults = {
  serverStart: false,
  pluginsLoaded: false,
  routesRegistered: false,
  serverListening: false
};

server.stdout.on('data', (data) => {
  const output = data.toString();
  console.log(output);
  
  // Check for successful plugin registration
  if (output.includes('All plugins registered successfully')) {
    testResults.pluginsLoaded = true;
    console.log('✅ Plugins loaded successfully');
  }
  
  // Check for successful route registration
  if (output.includes('All routes registered successfully')) {
    testResults.routesRegistered = true;
    console.log('✅ Routes registered successfully');
  }
  
  // Check if server is listening
  if (output.includes('ReadEra API server listening')) {
    testResults.serverListening = true;
    serverReady = true;
    console.log('✅ Server is listening on port 4000');
    
    // Run API tests after server starts
    setTimeout(() => {
      runAPITests();
    }, 2000);
  }
});

server.stderr.on('data', (data) => {
  const error = data.toString();
  console.error('❌ Server Error:', error);
  
  if (error.includes('Failed to start server')) {
    console.log('❌ Server failed to start');
    process.exit(1);
  }
});

async function runAPITests() {
  console.log('\n🧪 Running API Tests...\n');
  
  try {
    // Test health endpoint
    const healthResponse = await fetch('http://localhost:4000/health');
    if (healthResponse.ok) {
      console.log('✅ Health endpoint working');
    } else {
      console.log('❌ Health endpoint failed');
    }
    
    // Test API info endpoint
    const apiResponse = await fetch('http://localhost:4000/api');
    if (apiResponse.ok) {
      console.log('✅ API info endpoint working');
    } else {
      console.log('❌ API info endpoint failed');
    }
    
    // Test content endpoint (should work without auth for GET)
    const contentResponse = await fetch('http://localhost:4000/api/content');
    if (contentResponse.ok) {
      console.log('✅ Content endpoint working');
    } else {
      console.log('❌ Content endpoint failed');
    }
    
    console.log('\n📊 Test Results Summary:');
    console.log('- Server Start:', testResults.serverStart ? '✅' : '❌');
    console.log('- Plugins Loaded:', testResults.pluginsLoaded ? '✅' : '❌');
    console.log('- Routes Registered:', testResults.routesRegistered ? '✅' : '❌');
    console.log('- Server Listening:', testResults.serverListening ? '✅' : '❌');
    
    const allPassed = Object.values(testResults).every(result => result);
    console.log('\n🎯 Overall Result:', allPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED');
    
  } catch (error) {
    console.error('❌ API Test Error:', error.message);
  } finally {
    // Kill the server
    server.kill();
    process.exit(0);
  }
}

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n🛑 Test interrupted');
  server.kill();
  process.exit(0);
});

// Timeout after 30 seconds
setTimeout(() => {
  console.log('⏰ Test timeout - killing server');
  server.kill();
  process.exit(1);
}, 30000);