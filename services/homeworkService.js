/**
 * Homework Service
 * Manages assignment creation, student submissions, grading, and feedback.
 * 
 * IMPORTANT: All Firestore queries use single-field filters only.
 * Sorting is done client-side to avoid composite index requirements.
 */

const { db, bucket } = require('../config/firebase');
const { v4: uuidv4 } = require('uuid');

// Create an assignment
exports.createAssignment = async (data) => {
  const id = uuidv4();
  const assignment = {
    id,
    title: data.title,
    description: data.description || '',
    courseId: data.courseId || null,
    classId: data.classId || null,
    subjectId: data.subjectId || null,
    createdBy: data.createdBy,
    dueDate: data.dueDate ? new Date(data.dueDate) : null,
    maxMarks: parseInt(data.maxMarks) || 100,
    allowLateSubmission: data.allowLateSubmission === 'true' || data.allowLateSubmission === true,
    status: 'published',
    attachmentUrl: data.attachmentUrl || null,
    attachmentName: data.attachmentName || null,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  await db.collection('assignments').doc(id).set(assignment);
  return assignment;
};

// Get assignments (with optional filter) — NO compound where+orderBy queries
exports.getAssignments = async (filters = {}) => {
  let query = db.collection('assignments');

  // Apply only ONE filter at a time to avoid requiring composite indexes
  if (filters.createdBy) {
    query = query.where('createdBy', '==', filters.createdBy);
  } else if (filters.status) {
    query = query.where('status', '==', filters.status);
  } else if (filters.courseId) {
    query = query.where('courseId', '==', filters.courseId);
  }

  const snap = await query.get();
  let results = snap.docs.map(doc => doc.data());

  // Apply remaining filters in JS
  if (filters.createdBy && filters.status) {
    results = results.filter(a => a.status === filters.status);
  }
  if (filters.classId) {
    results = results.filter(a => a.classId === filters.classId);
  }

  // Sort client-side by createdAt desc
  results.sort((a, b) => {
    const ta = a.createdAt?._seconds || new Date(a.createdAt || 0).getTime() / 1000;
    const tb = b.createdAt?._seconds || new Date(b.createdAt || 0).getTime() / 1000;
    return tb - ta;
  });

  return results;
};

// Get single assignment by ID
exports.getAssignment = async (id) => {
  const doc = await db.collection('assignments').doc(id).get();
  return doc.exists ? doc.data() : null;
};

// Update assignment
exports.updateAssignment = async (id, data) => {
  await db.collection('assignments').doc(id).update({
    ...data,
    updatedAt: new Date()
  });
};

// Delete assignment
exports.deleteAssignment = async (id) => {
  await db.collection('assignments').doc(id).delete();
};

// Submit assignment (student)
exports.submitAssignment = async (data, file) => {
  const id = uuidv4();
  
  let fileUrl = null;
  let fileName = null;

  if (file && bucket) {
    try {
      const fileExtension = file.originalname.split('.').pop();
      const remoteFileName = `submissions/${data.assignmentId}/${data.studentId}/${id}.${fileExtension}`;
      const fileRef = bucket.file(remoteFileName);

      await fileRef.save(file.buffer, {
        metadata: { contentType: file.mimetype }
      });

      await fileRef.makePublic();
      fileUrl = `https://storage.googleapis.com/${bucket.name}/${remoteFileName}`;
      fileName = file.originalname;
    } catch (storageErr) {
      console.error('Storage upload failed for submission:', storageErr);
    }
  }

  const now = new Date();
  
  // Check if late
  const assignment = await exports.getAssignment(data.assignmentId);
  const isLate = assignment && assignment.dueDate && now > new Date(
    assignment.dueDate._seconds ? assignment.dueDate._seconds * 1000 : assignment.dueDate
  );

  const submission = {
    id,
    assignmentId: data.assignmentId,
    studentId: data.studentId,
    studentName: data.studentName || '',
    note: data.note || '',
    fileUrl,
    fileName,
    isLate: isLate || false,
    status: 'pending',
    marks: null,
    feedback: null,
    gradedBy: null,
    gradedAt: null,
    submittedAt: now
  };

  await db.collection('submissions').doc(id).set(submission);
  return submission;
};

// Get submissions for an assignment (teacher view)
// Uses single-field where only, JS-side filtering for additional conditions
exports.getSubmissions = async (filters = {}) => {
  let query = db.collection('submissions');
  
  // Apply only one primary filter to avoid composite index requirement
  if (filters.assignmentId) {
    query = query.where('assignmentId', '==', filters.assignmentId);
  } else if (filters.studentId) {
    query = query.where('studentId', '==', filters.studentId);
  }

  const snap = await query.get();
  let results = snap.docs.map(doc => doc.data());

  // Apply secondary filters in JS
  if (filters.assignmentId && filters.studentId) {
    results = results.filter(s => s.studentId === filters.studentId);
  }
  if (filters.status) {
    results = results.filter(s => s.status === filters.status);
  }

  // Sort by submittedAt desc (client-side)
  results.sort((a, b) => {
    const ta = a.submittedAt?._seconds || new Date(a.submittedAt || 0).getTime() / 1000;
    const tb = b.submittedAt?._seconds || new Date(b.submittedAt || 0).getTime() / 1000;
    return tb - ta;
  });

  return results;
};

// Grade a submission
exports.gradeSubmission = async (submissionId, { marks, feedback, gradedBy }) => {
  await db.collection('submissions').doc(submissionId).update({
    marks: parseInt(marks),
    feedback,
    gradedBy,
    status: 'graded',
    gradedAt: new Date()
  });
};

// Get submission by student for an assignment — uses compound where (may need index)
// Falls back to JS-side filter if Firestore compound query fails
exports.getStudentSubmission = async (assignmentId, studentId) => {
  try {
    const snap = await db.collection('submissions')
      .where('assignmentId', '==', assignmentId)
      .where('studentId', '==', studentId)
      .limit(1)
      .get();
    
    return snap.empty ? null : snap.docs[0].data();
  } catch (err) {
    // Fallback: fetch by assignmentId only, filter studentId in JS
    console.warn('getStudentSubmission fallback to single-field query:', err.message);
    const snap = await db.collection('submissions')
      .where('assignmentId', '==', assignmentId)
      .get();
    const found = snap.docs.map(d => d.data()).find(s => s.studentId === studentId);
    return found || null;
  }
};
