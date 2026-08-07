const app = require('../app');

function tracePath(targetPath) {
  const router = app._router;
  if (!router) {
    console.log('No router found.');
    return;
  }

  console.log(`Searching for layers matching: '${targetPath}'`);
  router.stack.forEach((layer, idx) => {
    if (layer.regexp && layer.regexp.test(targetPath)) {
      console.log(`Layer ${idx + 1}: name='${layer.name}', regexp=${layer.regexp}`);
      if (layer.handle && layer.handle.stack) {
        layer.handle.stack.forEach((subLayer, subIdx) => {
          // If it's a route, test the sub-path
          const subPath = targetPath.replace(layer.regexp, ''); // relative path
          const testPath = subPath.startsWith('/') ? subPath : '/' + subPath;
          if (subLayer.route && subLayer.regexp && subLayer.regexp.test(testPath)) {
            console.log(`  Subroute ${subIdx + 1}: path='${subLayer.route.path}'`);
            subLayer.route.stack.forEach((h, hIdx) => {
              console.log(`    Handler ${hIdx + 1}: name='${h.name || 'anonymous'}'`);
            });
          } else if (subLayer.name === 'router' && subLayer.regexp && subLayer.regexp.test(testPath)) {
            console.log(`  Subrouter ${subIdx + 1}: regexp=${subLayer.regexp}`);
            // Check nested sub-sub-routes
            subLayer.handle.stack.forEach((subSub, subSubIdx) => {
              if (subSub.route && subSub.regexp && subSub.regexp.test(testPath)) {
                console.log(`    Subsubroute ${subSubIdx + 1}: path='${subSub.route.path}'`);
                subSub.route.stack.forEach((h, hIdx) => {
                  console.log(`      Handler ${hIdx + 1}: name='${h.name || 'anonymous'}'`);
                });
              }
            });
          }
        });
      }
    }
  });
}

tracePath('/teacher/dashboard');
process.exit(0);
