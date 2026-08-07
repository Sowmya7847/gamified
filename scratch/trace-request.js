const express = require('express');
const app = require('../app');

async function simulate() {
  console.log('--- SIMULATING REQUEST TO /teacher/dashboard ---');
  
  // We can hook into the router handle method or inspect layer by layer
  const router = app._router;
  const req = {
    method: 'GET',
    url: '/teacher/dashboard',
    originalUrl: '/teacher/dashboard',
    cookies: { session: 'mock-session' },
    headers: {},
    query: {}
  };
  
  const res = {
    locals: {},
    setHeader: () => {},
    send: () => {},
    render: (view) => { console.log(`RENDER VIEW: ${view}`); },
    redirect: (url) => { console.log(`REDIRECT TO: ${url}`); }
  };

  // Let's trace matches manually by running test on regexp
  router.stack.forEach((layer, idx) => {
    if (layer.regexp && layer.regexp.test(req.url)) {
      console.log(`Main Layer ${idx} matches: ${layer.regexp} (name: ${layer.name})`);
      if (layer.handle && layer.handle.stack) {
        layer.handle.stack.forEach((sub, subIdx) => {
          // Adjust url for subrouter if needed
          const subUrl = req.url.replace(layer.regexp, '');
          const testUrl = subUrl.startsWith('/') ? subUrl : '/' + subUrl;
          if (sub.regexp && sub.regexp.test(testUrl)) {
            console.log(`  Sub Layer ${subIdx} matches: ${sub.regexp} (path: ${sub.route ? sub.route.path : 'router'})`);
            if (sub.route) {
              sub.route.stack.forEach((h, hIdx) => {
                console.log(`    Route Handler ${hIdx}: name='${h.name || 'anonymous'}'`);
              });
            } else if (sub.handle && sub.handle.stack) {
              // Sub sub router
              sub.handle.stack.forEach((subSub, subSubIdx) => {
                const subSubUrl = testUrl.replace(sub.regexp, '');
                const testSubSubUrl = subSubUrl.startsWith('/') ? subSubUrl : '/' + subSubUrl;
                if (subSub.regexp && subSub.regexp.test(testSubSubUrl)) {
                  console.log(`    Sub-Sub Layer ${subSubIdx} matches: ${subSub.regexp} (path: ${subSub.route ? subSub.route.path : 'router'})`);
                  if (subSub.route) {
                    subSub.route.stack.forEach((h, hIdx) => {
                      console.log(`      Sub-Sub Route Handler ${hIdx}: name='${h.name || 'anonymous'}'`);
                    });
                  }
                }
              });
            }
          }
        });
      }
    }
  });
}

simulate();
process.exit(0);
