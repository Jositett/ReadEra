// Create test accounts for ReadEra
async function createTestAccounts() {
  console.log('🔧 Creating ReadEra Test Accounts...\n');

  const accounts = [
    {
      email: 'admin@readera.com',
      username: 'admin',
      password: 'Admin123!',
      role: 'ADMIN'
    },
    {
      email: 'editor@readera.com', 
      username: 'editor',
      password: 'Editor123!',
      role: 'EDITOR'
    },
    {
      email: 'user@readera.com',
      username: 'testuser',
      password: 'User123!',
      role: 'USER'
    }
  ];

  for (const account of accounts) {
    try {
      const response = await fetch('http://localhost:4000/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: account.email,
          username: account.username,
          password: account.password,
          confirmPassword: account.password
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log(`✅ Created ${account.role}: ${account.email}`);
        console.log(`   Username: ${account.username}`);
        console.log(`   Password: ${account.password}`);
        console.log(`   User ID: ${result.data.user.id}\n`);
      } else {
        const error = await response.json();
        console.log(`❌ Failed to create ${account.email}: ${error.message}\n`);
      }
    } catch (error) {
      console.log(`❌ Error creating ${account.email}: ${error.message}\n`);
    }
  }

  console.log('📋 Test Account Summary:');
  console.log('========================');
  accounts.forEach(account => {
    console.log(`${account.role.padEnd(8)} | ${account.email.padEnd(20)} | ${account.password}`);
  });
  console.log('\n🌐 Frontend: http://localhost:3000');
  console.log('🔧 Backend:  http://localhost:4000');
  console.log('🧪 API Test: http://localhost:3000/api-test');
}

createTestAccounts();