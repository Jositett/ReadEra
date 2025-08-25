const jwt = require('jsonwebtoken');

// Test JWT token creation and verification
const JWT_SECRET = process.env.JWT_SECRET || 'dev-super-secret-jwt-key-change-in-production';

console.log('🔍 Starting JWT Authentication Debug Test');
console.log('================================================');

// 1. Test token generation
console.log('\n1. Testing JWT Token Generation...');
const testPayload = {
  id: 'test-user-123',
  email: 'test@example.com',
  role: 'USER'
};

try {
  const token = jwt.sign(testPayload, JWT_SECRET, {
    expiresIn: '1h',
    issuer: 'readera',
    audience: 'readera-users'
  });

  console.log('✅ Token generated successfully');
  console.log('Token length:', token.length);
  console.log('Token prefix:', token.substring(0, 20) + '...');

  // 2. Test token verification
  console.log('\n2. Testing JWT Token Verification...');
  const decoded = jwt.verify(token, JWT_SECRET, {
    issuer: 'readera',
    audience: 'readera-users'
  });

  console.log('✅ Token verified successfully');
  console.log('Decoded payload:', decoded);

  // 3. Test with Bearer prefix
  console.log('\n3. Testing Bearer Token Extraction...');
  const bearerToken = `Bearer ${token}`;
  const extractedToken = bearerToken.startsWith('Bearer ') ? bearerToken.substring(7) : null;

  if (extractedToken) {
    console.log('✅ Token extracted from Bearer header successfully');
    console.log('Extracted token length:', extractedToken.length);

    // Verify extracted token
    const decodedExtracted = jwt.verify(extractedToken, JWT_SECRET, {
      issuer: 'readera',
      audience: 'readera-users'
    });

    console.log('✅ Extracted token verified successfully');
    console.log('Decoded extracted payload:', decodedExtracted);
  } else {
    console.log('❌ Failed to extract token from Bearer header');
  }

} catch (error) {
  console.error('❌ JWT Test Failed:', error.message);
  console.error('Error details:', error);
}

console.log('\n================================================');
console.log('🔍 JWT Debug Test Complete');
console.log('================================================');