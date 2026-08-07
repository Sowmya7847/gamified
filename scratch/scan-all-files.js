const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    if (isDirectory) {
      if (f !== 'node_modules' && f !== '.git' && f !== '.agents') {
        walkDir(dirPath, callback);
      }
    } else {
      callback(dirPath);
    }
  });
}

console.log('Scanning files for teacher/dashboard...');
walkDir(path.join(__dirname, '../'), (filePath) => {
  if (filePath.endsWith('.js') || filePath.endsWith('.ejs') || filePath.endsWith('.json')) {
    const content = fs.readFileSync(filePath, 'utf8');
    if (content.includes('teacher/dashboard')) {
      console.log(`Match in file: ${path.relative(path.join(__dirname, '../'), filePath)}`);
      // Print matching lines
      const lines = content.split('\n');
      lines.forEach((l, idx) => {
        if (l.includes('teacher/dashboard')) {
          console.log(`  Line ${idx + 1}: ${l.trim()}`);
        }
      });
    }
  }
});
