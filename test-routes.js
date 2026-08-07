const http = require('http');

const paths = [
  '/', '/login', '/register', '/student/dashboard', '/teacher/dashboard', '/admin/dashboard',
  '/courses', '/forum', '/test', '/student/analytics', '/teacher/analytics',
  '/live-classes', '/whiteboard', '/student/certificates', '/chat', '/dev/switch-role/admin'
];

async function checkRoutes() {
  for (const path of paths) {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: 'GET'
    };
    
    await new Promise((resolve) => {
      const req = http.request(options, (res) => {
        console.log([] );
        resolve();
      });
      req.on('error', (e) => {
        console.error([ERROR] : );
        resolve();
      });
      req.end();
    });
  }
}

checkRoutes();