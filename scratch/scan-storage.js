const fs = require('fs');
const path = require('path');

const dirs = ['services', 'controllers', 'utils'];

function scanDirs() {
  dirs.forEach(d => {
    const dirPath = path.join(__dirname, '../', d);
    if (!fs.existsSync(dirPath)) return;

    const files = fs.readdirSync(dirPath);
    files.forEach(f => {
      if (!f.endsWith('.js')) return;
      
      const filePath = path.join(dirPath, f);
      const content = fs.readFileSync(filePath, 'utf8');
      
      if (content.includes('storage') && !content.includes('localStorage')) {
        console.log(`File: ${d}/${f} contains 'storage' reference.`);
        // Find line numbers
        const lines = content.split('\n');
        lines.forEach((l, idx) => {
          if (l.includes('storage') && !l.includes('localStorage')) {
            console.log(`  Line ${idx + 1}: ${l.trim()}`);
          }
        });
      }
    });
  });
}

scanDirs();
