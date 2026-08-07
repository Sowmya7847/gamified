const express = require('express');
const app = require('../app'); // Wait, app.js might start listening immediately

// We can just load app and trace the router stack
console.log('--- ROUTE TRACER ---');
const routes = [];

function traceStack(stack, prefix = '') {
  stack.forEach(layer => {
    if (layer.route) {
      const methods = Object.keys(layer.route.methods).join(',').toUpperCase();
      const path = prefix + layer.route.path;
      routes.push({ path, methods, keys: layer.keys, handle: layer.route.stack });
    } else if (layer.name === 'router' && layer.handle.stack) {
      let routeRegexp = layer.regexp.toString();
      let pathPrefix = prefix;
      
      // Try to extract literal prefix from regex
      const match = routeRegexp.match(/^\/\^\\([a-zA-Z0-9_\-\/]+)/);
      if (match) {
        pathPrefix = prefix + '/' + match[1];
      }
      traceStack(layer.handle.stack, pathPrefix);
    }
  });
}

// Find app router
const router = app._router || app.router;
if (router && router.stack) {
  traceStack(router.stack);
}

console.log(`Found ${routes.length} routes in the stack.`);

// Filter for matches to /teacher/dashboard
const pathToCheck = '/teacher/dashboard';
console.log(`\nMatching routes for: '${pathToCheck}'`);

const pathRegexp = require('path-to-regexp');

routes.forEach(r => {
  // Convert express path to regex or try to match
  try {
    // Basic match
    const cleanPath = r.path.replace(/\/+/g, '/');
    const keys = [];
    const re = pathRegexp.pathToRegexp(cleanPath, keys);
    if (re.test(pathToCheck)) {
      console.log(`✔ Match: ${r.methods} ${cleanPath}`);
      // Log middleware names
      const middlewares = r.handle.map(h => h.name || 'anonymous');
      console.log(`  Middlewares: ${middlewares.join(' -> ')}`);
    }
  } catch (err) {
    // Ignore invalid route path syntaxes for pathToRegexp
  }
});

process.exit(0);
