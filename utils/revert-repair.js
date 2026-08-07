const fs = require('fs');
const path = require('path');

const viewsDir = path.join(__dirname, '../views');

function walkSync(dir, filelist) {
  const files = fs.readdirSync(dir);
  filelist = filelist || [];
  files.forEach(function(file) {
    if (fs.statSync(path.join(dir, file)).isDirectory()) {
      filelist = walkSync(path.join(dir, file), filelist);
    } else {
      if (file.endsWith('.ejs')) filelist.push(path.join(dir, file));
    }
  });
  return filelist;
}

const ejsFiles = walkSync(viewsDir);
let filesModified = 0;

ejsFiles.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;

  // Regex matches <%- include('/partials/something') %>
  const includeRegex = /<%-?\s*include\s*\(\s*['"]\/partials\/(.*?)['"]\s*\)\s*%>/g;
  
  content = content.replace(includeRegex, (match, partialName) => {
    // Calculate relative path from this file's directory to the partials directory
    const fileDir = path.dirname(file);
    const partialsDir = path.join(viewsDir, 'partials');
    
    let relPath = path.relative(fileDir, partialsDir);
    // path.relative on Windows uses backslashes, so replace with forward slashes
    relPath = relPath.replace(/\\/g, '/');
    
    // If they are in the same dir (unlikely for views/partials), relPath is empty
    if (relPath === '') relPath = '.';
    
    // Ensure it starts with ./ or ../
    if (!relPath.startsWith('.')) {
        relPath = './' + relPath;
    }
    
    return `<%- include('${relPath}/${partialName}') %>`;
  });

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
    filesModified++;
  }
});

console.log(`[REPAIR BOT 2.0] Reverted ${filesModified} templates to relative includes to fix Windows absolute path bug.`);
