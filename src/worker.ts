#!/usr/bin/env tsx
import './services/jobProcessor';

console.log('🔄 Background workers started');
console.log('📝 Content processing worker: Active');
console.log('📧 Email notification worker: Active');
console.log('Press Ctrl+C to stop workers');

// Keep the process alive
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down workers...');
  process.exit(0);
});