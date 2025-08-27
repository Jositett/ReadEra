const fs = require('fs');
const path = require('path');

// Simple test to verify EPUB files exist and are readable
async function testEPUBFiles() {
  const uploadsDir = path.join(__dirname, 'uploads');
  const epubFiles = fs.readdirSync(uploadsDir).filter(file => file.endsWith('.epub'));
  
  console.log('📚 Found EPUB files:');
  epubFiles.forEach(file => {
    const filePath = path.join(uploadsDir, file);
    const stats = fs.statSync(filePath);
    console.log(`  - ${file} (${Math.round(stats.size / 1024)}KB)`);
  });
  
  if (epubFiles.length > 0) {
    console.log('\n✅ EPUB files are available for testing the enhanced processor');
    console.log('📝 Next: Test the frontend upload form with these files');
  } else {
    console.log('\n❌ No EPUB files found for testing');
  }
}

testEPUBFiles().catch(console.error);