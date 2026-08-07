/**
 * Course Controller
 * Manages HTTP routing requests for courses, material uploads, and video streams.
 */

const courseService = require('../services/courseService');
const videoProgressService = require('../services/videoProgressService');
const { db } = require('../config/firebase');

// List courses
exports.listCourses = async (req, res) => {
  try {
    const courses = await courseService.listCourses({
      teacherId: req.userDoc.role === 'teacher' ? req.userDoc.uid : null,
      status: req.userDoc.role === 'student' ? 'published' : null
    });

    const classesSnap = await db.collection('classes').get();
    const classes = classesSnap.docs.map(doc => doc.data());

    res.render('courses/list', {
      title: 'NCERT Courses - LMS',
      userDoc: req.userDoc,
      courses,
      classes,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error listing courses:', error);
    res.redirect('/dashboard?error=Failed+to+load+courses.');
  }
};

// Course Details
exports.getCourseDetails = async (req, res) => {
  const courseId = req.params.id;
  try {
    const course = await courseService.getCourse(courseId);
    if (!course) {
      return res.redirect('/courses?error=Course+not+found.');
    }

    const materials = await courseService.getCourseMaterials(courseId);

    res.render('courses/details', {
      title: `${course.title} - LMS`,
      userDoc: req.userDoc,
      course,
      materials,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error fetching course details:', error);
    res.redirect('/courses?error=Failed+to+load+course+details.');
  }
};

// Create Course form EJS
exports.getCreateCourse = async (req, res) => {
  try {
    const classesSnap = await db.collection('classes').get();
    const classes = classesSnap.docs.map(doc => doc.data());

    const subjectsSnap = await db.collection('subjects').get();
    const subjects = subjectsSnap.docs.map(doc => doc.data());

    res.render('courses/create', {
      title: 'Create NCERT Course',
      userDoc: req.userDoc,
      classes,
      subjects,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error loading course creation form:', error);
    res.redirect('/courses?error=Failed+to+load+creation+form.');
  }
};

// Handle course creation POST
exports.postCreateCourse = async (req, res) => {
  const { title, description, classId, subjectId } = req.body;
  if (!title || !classId || !subjectId) {
    return res.redirect('/courses/create?error=Required+fields+are+missing.');
  }

  try {
    await courseService.createCourse({
      title,
      description,
      classId,
      subjectId,
      teacherId: req.userDoc.uid,
      teacherName: req.userDoc.displayName || req.userDoc.fullName || 'Teacher',
      status: 'draft'
    });

    res.redirect('/courses?success=Course+created+successfully+as+draft.');
  } catch (error) {
    console.error('Error creating course:', error);
    res.redirect('/courses/create?error=Failed+to+create+course.');
  }
};

// Upload course material attachment
exports.postAddMaterial = async (req, res) => {
  const courseId = req.params.id;
  const { title, type, url } = req.body;

  try {
    await courseService.addCourseMaterial({
      courseId,
      title,
      type,
      url
    }, req.file);

    res.redirect(`/courses/${courseId}?success=Material+added+successfully.`);
  } catch (error) {
    console.error('Error uploading course material:', error);
    res.redirect(`/courses/${courseId}?error=Failed+to+upload+material.`);
  }
};

// Toggle course status (publish/archive)
exports.toggleCourseStatus = async (req, res) => {
  const courseId = req.params.id;
  const { status } = req.body;

  try {
    const updateData = { status };
    if (status === 'published') {
      updateData.publishedAt = new Date().toISOString();
    }
    await courseService.updateCourse(courseId, updateData);
    res.redirect(`/courses/${courseId}?success=Course+status+updated+to+${status}.`);
  } catch (error) {
    console.error('Error updating course status:', error);
    res.redirect(`/courses/${courseId}?error=Failed+to+change+course+status.`);
  }
};

// Delete course
exports.postDeleteCourse = async (req, res) => {
  const courseId = req.params.id;
  try {
    await courseService.deleteCourse(courseId);
    res.redirect('/courses?success=Course+deleted+successfully.');
  } catch (error) {
    console.error('Error deleting course:', error);
    res.redirect(`/courses/${courseId}?error=Failed+to+delete+course.`);
  }
};

// GET /courses/:id/player/:materialId
exports.getVideoPlayer = async (req, res) => {
  const { id, materialId } = req.params;
  try {
    const course = await courseService.getCourse(id);
    if (!course) return res.redirect('/courses?error=Course+not+found.');

    const materials = await courseService.getCourseMaterials(id);
    const materialIndex = materials.findIndex(m => m.id === materialId);
    if (materialIndex === -1) return res.redirect(`/courses/${id}?error=Material+not+found.`);
    
    const material = materials[materialIndex];
    const prevMaterial = materialIndex > 0 ? materials[materialIndex - 1] : null;
    const nextMaterial = materialIndex < materials.length - 1 ? materials[materialIndex + 1] : null;

    let savedProgress = 0;
    try {
      const progressDoc = await videoProgressService.getProgress(req.userDoc.uid, id, materialId);
      if (progressDoc) savedProgress = progressDoc.lastPosition || 0;
    } catch (e) { console.error(e); }

    // Fetch dynamic enrollment progress
    const enrollmentDoc = await db.collection('enrollments').doc(`${req.userDoc.uid}_${id}`).get();
    const enrollment = enrollmentDoc.exists ? enrollmentDoc.data() : { progressPercent: 0 };

    // Fetch all completed lessons
    const progressSnap = await db.collection('progress')
      .where('studentId', '==', req.userDoc.uid)
      .where('courseId', '==', id)
      .where('completed', '==', true)
      .get();
    const completedLessonIds = new Set(progressSnap.docs.map(doc => doc.data().lessonId));

    const notesSnap = await db.collection('notes')
      .where('userId', '==', req.userDoc.uid)
      .where('materialId', '==', materialId)
      .get();
    
    const myNotes = notesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a, b) => a.timestamp - b.timestamp);

    res.render('courses/player', {
      title: `${material.title} - ${course.title}`,
      userDoc: req.userDoc,
      course,
      material,
      materials,
      prevMaterial,
      nextMaterial,
      savedProgress,
      myNotes,
      enrollment,
      completedLessonIds
    });
  } catch (error) {
    console.error('Error loading player:', error);
    res.redirect(`/courses/${id}?error=Failed+to+load+player.`);
  }
};

// POST /courses/:id/progress/:materialId  
exports.saveVideoProgress = async (req, res) => {
  const { id: courseId, materialId } = req.params;
  const { currentTime, duration } = req.body;
  try {
    await videoProgressService.saveProgress(req.userDoc.uid, courseId, materialId, currentTime, duration);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save progress' });
  }
};

// POST /courses/notes/:materialId
exports.saveNote = async (req, res) => {
  const { materialId } = req.params;
  const { text, timestamp } = req.body;
  try {
    const docRef = await db.collection('notes').add({
      userId: req.userDoc.uid,
      materialId,
      text,
      timestamp,
      createdAt: new Date().toISOString()
    });
    res.json({ success: true, id: docRef.id });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save note' });
  }
};

// GET /courses/notes/:materialId
exports.getNotes = async (req, res) => {
  const { materialId } = req.params;
  try {
    const notesSnap = await db.collection('notes')
      .where('userId', '==', req.userDoc.uid)
      .where('materialId', '==', materialId)
      .get();
    let notes = notesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    notes.sort((a, b) => a.timestamp - b.timestamp);
    res.json({ notes });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get notes' });
  }
};

// POST /courses/:id/enroll
exports.enrollCourse = async (req, res) => {
  const courseId = req.params.id;
  try {
    const materialsSnap = await db.collection('courseMaterials').where('courseId', '==', courseId).get();
    const totalLessons = materialsSnap.size || 1;

    const enrollmentRef = db.collection('enrollments').doc(`${req.userDoc.uid}_${courseId}`);
    
    // Use merge: true so we don't accidentally overwrite if already enrolled
    await enrollmentRef.set({
      studentId: req.userDoc.uid,
      courseId,
      enrolledAt: new Date().toISOString(),
      lastAccessedAt: new Date().toISOString(),
      progressPercent: 0,
      completedLessons: 0,
      totalLessons: totalLessons,
      status: 'in_progress'
    }, { merge: true });
    
    res.redirect(`/courses/${courseId}?success=Enrolled+successfully.`);
  } catch (error) {
    res.redirect(`/courses/${courseId}?error=Failed+to+enroll.`);
  }
};

// POST /courses/:id/clone (teacher)
exports.cloneCourse = async (req, res) => {
  const courseId = req.params.id;
  try {
    const courseSnap = await db.collection('courses').doc(courseId).get();
    if (!courseSnap.exists) return res.redirect('/courses?error=Course+not+found');
    const courseData = courseSnap.data();
    
    courseData.title = `Copy of ${courseData.title}`;
    courseData.status = 'draft';
    courseData.createdAt = new Date().toISOString();
    
    const newCourseRef = await db.collection('courses').add(courseData);
    
    const materialsSnap = await db.collection('courseMaterials').where('courseId', '==', courseId).get();
    for (const doc of materialsSnap.docs) {
      const matData = doc.data();
      matData.courseId = newCourseRef.id;
      matData.createdAt = new Date().toISOString();
      await db.collection('courseMaterials').add(matData);
    }
    
    res.redirect(`/courses/${newCourseRef.id}?success=Course+cloned+successfully.`);
  } catch (error) {
    res.redirect(`/courses/${courseId}?error=Failed+to+clone+course.`);
  }
};
