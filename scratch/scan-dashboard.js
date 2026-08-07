const fs = require('fs');
const path = require('path');

const dirPath = path.join(__dirname, '../routes');
const files = fs.readdirSync(dirPath);

files.forEach(f => {
  if (!f.endsWith('.js')) return;
  const filePath = path.join(dirPath, f);
  const content = fs.readFileSync(filePath, 'utf8');
  
  if (content.includes('dashboard')) {
    console.log(`\n=== File: routes/${f} ===`);
    const lines = content.split('\n');
    lines.forEach((l, idx) => {
      if (l.includes('dashboard')) {
        console.log(`  Line ${idx + 1}: ${l.trim()}`);
      }
    });
  }
});
