const app = require('../app');

function traceTeacherDashboard() {
  const router = app._router;
  if (!router) {
    console.log('No router found.');
    return;
  }

  // Find the /teacher subrouter
  const teacherLayer = router.stack.find(layer => layer.regexp.toString().includes('teacher'));
  if (!teacherLayer) {
    console.log('No /teacher layer found.');
    return;
  }

  console.log('Teacher Layer Regex:', teacherLayer.regexp.toString());
  const teacherRouter = teacherLayer.handle;
  if (teacherRouter && teacherRouter.stack) {
    teacherRouter.stack.forEach(layer => {
      if (layer.route) {
        console.log(`Route Path: ${layer.route.path}`);
        layer.route.stack.forEach((handler, idx) => {
          console.log(`  Handler ${idx + 1}: ${handler.name || 'anonymous'}`);
          // If it's a role middleware, let's try to inspect its bound values if possible
          // But since it's a closure, we can't inspect directly unless we check its string representation
        });
      }
    });
  }
}

traceTeacherDashboard();
process.exit(0);
