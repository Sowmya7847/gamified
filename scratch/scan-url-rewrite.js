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

console.log('Scanning files for req.url reassignments...');
walkDir(path.join(__dirname, '../'), (filePath) => {
  if (filePath.endsWith('.js')) {
    const content = fs.readFileSync(filePath, 'utf8');
    if (content.includes('req.url') && (content.includes('=') || content.includes('replace'))) {
      console.log(`Match: ${path.relative(path.join(__dirname, '../'), filePath)}`);
    }
  }
});
