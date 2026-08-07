/**
 * Course Service
 * Handles database operations for Courses and Course Materials in Firestore.
 */

const { db, bucket } = require('../config/firebase');

/**
 * Create a new Course.
 */
const createCourse = async (courseData) => {
  const coursesRef = db.collection('courses');
  const courseId = coursesRef.doc().id;

  const finalCourse = {
    courseId,
    title: courseData.title,
    description: courseData.description,
    classId: courseData.classId,
    subjectId: courseData.subjectId,
    chapterId: courseData.chapterId || null,
    topicId: courseData.topicId || null,
    teacherId: courseData.teacherId,
    teacherName: courseData.teacherName || 'Unknown Teacher',
    status: courseData.status || 'draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  await coursesRef.doc(courseId).set(finalCourse);
  return finalCourse;
};

/**
 * List courses with filters.
 */
const listCourses = async (filters = {}) => {
  let query = db.collection('courses');

  if (filters.classId) {
    query = query.where('classId', '==', filters.classId);
  }
  if (filters.subjectId) {
    query = query.where('subjectId', '==', filters.subjectId);
  }
  if (filters.teacherId) {
    query = query.where('teacherId', '==', filters.teacherId);
  }
  if (filters.status) {
    query = query.where('status', '==', filters.status);
  }

  const snap = await query.get();
  return snap.docs.map(doc => doc.data());
};

/**
 * Fetch a single Course by ID.
 */
const getCourse = async (courseId) => {
  const doc = await db.collection('courses').doc(courseId).get();
  return doc.exists ? doc.data() : null;
};

/**
 * Update an existing Course.
 */
const updateCourse = async (courseId, updateData) => {
  const courseRef = db.collection('courses').doc(courseId);
  await courseRef.update({
    ...updateData,
    updatedAt: new Date().toISOString()
  });
};

/**
 * Delete a Course and its associated materials.
 */
const deleteCourse = async (courseId) => {
  // Delete course materials first
  const materialsSnap = await db.collection('courseMaterials').where('courseId', '==', courseId).get();
  const batch = db.batch();
  
  materialsSnap.docs.forEach(doc => {
    batch.delete(doc.ref);
  });

  // Delete the course itself
  batch.delete(db.collection('courses').doc(courseId));
  await batch.commit();
};

/**
 * Add course material (Video, Notes, PPT, Assignment).
 */
const addCourseMaterial = async (materialData, file = null) => {
  const materialsRef = db.collection('courseMaterials');
  const materialId = materialsRef.doc().id;

  let url = materialData.url || '';

  if (file) {
    const filename = `${Date.now()}_${file.originalname}`;
    const destination = `courses/${materialData.courseId}/${filename}`;
    const fileUpload = bucket.file(destination);

    await fileUpload.save(file.buffer, {
      contentType: file.mimetype,
      resumable: false
    });

    // Generate public file link
    url = `https://storage.googleapis.com/${bucket.name}/${destination}`;
  }

  const finalMaterial = {
    materialId,
    courseId: materialData.courseId,
    title: materialData.title,
    type: materialData.type, // 'video', 'pdf', 'docx', 'ppt', 'assignment'
    url,
    createdAt: new Date().toISOString()
  };

  await materialsRef.doc(materialId).set(finalMaterial);
  return finalMaterial;
};

/**
 * Get all materials for a specific Course.
 */
const getCourseMaterials = async (courseId) => {
  const snap = await db.collection('courseMaterials')
    .where('courseId', '==', courseId)
    .get();
  return snap.docs.map(doc => doc.data());
};

module.exports = {
  createCourse,
  listCourses,
  getCourse,
  updateCourse,
  deleteCourse,
  addCourseMaterial,
  getCourseMaterials
};
