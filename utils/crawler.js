const fs = require('fs');
const path = require('path');

// A simple script to find missing routes from hrefs in EJS files

const viewsDir = path.join(__dirname, '../views');
const routesDir = path.join(__dirname, '../routes');

let allHrefs = new Set();
let allRoutes = new Set();

function walkSync(dir, filelist) {
  files = fs.readdirSync(dir);
  filelist = filelist || [];
  files.forEach(function(file) {
    if (fs.statSync(dir + '/' + file).isDirectory()) {
      filelist = walkSync(dir + '/' + file, filelist);
    }
    else {
      filelist.push(dir + '/' + file);
    }
  });
  return filelist;
}

const ejsFiles = walkSync(viewsDir).filter(f => f.endsWith('.ejs'));

ejsFiles.forEach(file => {
  const content = fs.readFileSync(file, 'utf8');
  // Match href="/some/path"
  const regex = /href="(\/[a-zA-Z0-9\-\/]+)"/g;
  let match;
  while ((match = regex.exec(content)) !== null) {
    allHrefs.add(match[1]);
  }
});

const jsFiles = walkSync(routesDir).filter(f => f.endsWith('.js'));

jsFiles.forEach(file => {
  const content = fs.readFileSync(file, 'utf8');
  const regex = /router\.(get|post|put|delete)\('(\/[a-zA-Z0-9\-\/:]+)'/g;
  let match;
  while ((match = regex.exec(content)) !== null) {
    // Add both the raw route and a simplified version without params
    let route = match[2];
    allRoutes.add(route);
    // Rough approximation to handle dynamic routes like /courses/:id
    route = route.replace(/\/:[a-zA-Z0-9_]+/g, '');
    allRoutes.add(route);
  }
});

const missingRoutes = [];
allHrefs.forEach(href => {
  let found = false;
  allRoutes.forEach(route => {
     if (href.startsWith(route) || route.startsWith(href)) {
         found = true;
     }
  });
  // Handle some common dynamic patterns manually
  if (href.match(/^\/courses\/[a-zA-Z0-9_]+\/player/)) found = true;
  if (href.match(/^\/courses\/[a-zA-Z0-9_]+/)) found = true;
  if (href.match(/^\/admin\/teachers\/[a-zA-Z0-9_]+\/profile/)) found = true;
  if (href.match(/^\/admin\/users\/[a-zA-Z0-9_]+/)) found = true;
  if (href.match(/^\/forum\/[a-zA-Z0-9_]+/)) found = true;
  
  if (!found && href !== '/') {
    missingRoutes.push(href);
  }
});

console.log(JSON.stringify(missingRoutes, null, 2));
