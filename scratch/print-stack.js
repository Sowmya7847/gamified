const app = require('../app');

function printRoutes() {
  const router = app._router;
  if (!router) {
    console.log('No router found.');
    return;
  }

  console.log('--- Express Main App Router Stack ---');
  router.stack.forEach((layer, idx) => {
    if (layer.route) {
      console.log(`[ROUTE] ${layer.route.path}`);
    } else if (layer.name === 'router') {
      console.log(`[ROUTER] regexp: ${layer.regexp}`);
      // Trace nested router stack
      layer.handle.stack.forEach((subLayer, subIdx) => {
        if (subLayer.route) {
          const methods = Object.keys(subLayer.route.methods).join(',').toUpperCase();
          console.log(`  [SUBROUTE] ${methods} ${subLayer.route.path}`);
          subLayer.route.stack.forEach(handler => {
            console.log(`    - Handler: ${handler.name || 'anonymous'}`);
          });
        } else if (subLayer.name === 'router') {
          console.log(`  [SUBROUTER] regexp: ${subLayer.regexp}`);
          subLayer.handle.stack.forEach(subSub => {
            if (subSub.route) {
              const methods = Object.keys(subSub.route.methods).join(',').toUpperCase();
              console.log(`    [SUBSUBROUTE] ${methods} ${subSub.route.path}`);
            }
          });
        }
      });
    } else {
      console.log(`[MIDDLEWARE] ${layer.name}`);
    }
  });
}

printRoutes();
process.exit(0);
