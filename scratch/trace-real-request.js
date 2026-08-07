const express = require('express');
const app = express();

const studentRouter = express.Router();
studentRouter.get('/dashboard', (req, res, next) => {
  console.log('--- STUDENT ROUTE MATCHED ---');
  next();
});

const teacherRouter = express.Router();
teacherRouter.get('/dashboard', (req, res, next) => {
  console.log('--- TEACHER ROUTE MATCHED ---');
  next();
});

app.use('/student', studentRouter);
app.use('/teacher', teacherRouter);

const req = {
  method: 'GET',
  url: '/teacher/dashboard'
};

app._router.handle(req, {
  locals: {},
  setHeader: () => {},
  end: () => {}
}, () => {
  console.log('Finished processing.');
});
