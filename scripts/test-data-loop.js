const { db } = require('../config/firebase');

async function testDataLoop() {
  console.log('--- STARTING END-TO-END DATA LOOP VERIFICATION ---');

  const teacherId = 'teacher-123';
  const studentId = 'student-456';

  // 1. Teacher creates course
  console.log('1. Teacher creating course...');
  const courseRef = db.collection('courses').doc();
  const courseId = courseRef.id;
  await courseRef.set({
    teacherId,
    title: 'Automated E2E Course',
    status: 'published',
    createdAt: new Date().toISOString()
  });

  // 2. Add material
  console.log('2. Adding material...');
  const materialRef = db.collection('courseMaterials').doc();
  const materialId = materialRef.id;
  await materialRef.set({
    courseId,
    title: 'Lesson 1: Intro',
    type: 'video',
    url: 'http://example.com/video.mp4',
    duration: 100,
    order: 1
  });

  // 3. Student enrolls
  console.log('3. Student enrolling...');
  const enrollmentRef = db.collection('enrollments').doc(`${studentId}_${courseId}`);
  await enrollmentRef.set({
    studentId,
    courseId,
    status: 'in_progress',
    progressPercent: 0,
    enrolledAt: new Date().toISOString()
  });

  // 4. Student saves progress
  console.log('4. Student saving progress (watched 100%)...');
  const progressRef = db.collection('progress').doc(`${studentId}_${courseId}_${materialId}`);
  await progressRef.set({
    studentId,
    courseId,
    lessonId: materialId,
    watchedSeconds: 100,
    durationSeconds: 100,
    percentage: 100,
    completed: true,
    lastAccessedAt: new Date().toISOString()
  });

  // 5. Update enrollment
  console.log('5. Updating enrollment to completed...');
  await enrollmentRef.set({
    progressPercent: 100,
    status: 'completed',
    completedAt: new Date().toISOString()
  }, { merge: true });

  // 6. Verify Teacher Analytics
  console.log('6. Verifying Teacher Analytics Query...');
  const myCourses = await db.collection('courses').where('teacherId', '==', teacherId).get();
  console.log(`Found ${myCourses.size} courses for teacher.`);
  
  const enrollments = await db.collection('enrollments').where('courseId', '==', courseId).get();
  let completedCount = 0;
  enrollments.forEach(doc => {
    if (doc.data().status === 'completed') completedCount++;
  });
  console.log(`Course has ${enrollments.size} enrollments, ${completedCount} completed.`);
  
  if (completedCount === 1) {
    console.log('--- VERIFICATION SUCCESS: E2E LOOP COMPLETE ---');
  } else {
    console.log('--- VERIFICATION FAILED: ENROLLMENT NOT COMPLETED ---');
  }

  // Cleanup
  console.log('Cleaning up test data...');
  await courseRef.delete();
  await materialRef.delete();
  await enrollmentRef.delete();
  await progressRef.delete();
  
  console.log('Done.');
  process.exit(0);
}

testDataLoop().catch(console.error);
