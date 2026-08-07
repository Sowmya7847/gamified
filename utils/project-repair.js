const fs = require('fs');
const path = require('path');

console.log('[REPAIR BOT] Initializing EJS Include Standardization...');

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

  // Convert all relative includes (e.g. ../partials/header or ../../../partials/header)
  // to absolute includes against the Express views root (e.g. /partials/header)
  // Regex matches <%- include('any_amount_of_../partials/something') %>
  const includeRegex = /<%-?\s*include\s*\(\s*['"](\.\.\/)*partials\/(.*?)['"]\s*\)\s*%>/g;
  
  content = content.replace(includeRegex, (match, dotdots, partialName) => {
    return `<%- include('/partials/${partialName}') %>`;
  });

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
    filesModified++;
  }
});

console.log(`[REPAIR BOT] Standardization Complete. Converted fragile relative includes to absolute includes in ${filesModified} EJS templates.`);
