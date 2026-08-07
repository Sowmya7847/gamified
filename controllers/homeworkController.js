/**
 * Homework Controller
 * Handles assignment creation by teachers, student submissions, grading and feedback.
 */

const homeworkService = require('../services/homeworkService');
const { db } = require('../config/firebase');

// ======================= TEACHER ACTIONS =======================

// GET /homework/manage - List teacher's assignments
exports.getManageHomework = async (req, res) => {
  try {
    const assignments = await homeworkService.getAssignments({ createdBy: req.userDoc.uid });
    
    // Attach submission count to each assignment
    const assignmentsWithCounts = await Promise.all(assignments.map(async (a) => {
      const subs = await homeworkService.getSubmissions({ assignmentId: a.id });
      return {
        ...a,
        submissionCount: subs.length,
        pendingCount: subs.filter(s => s.status === 'pending').length
      };
    }));

    res.render('homework/manage', {
      title: 'Manage Assignments - NCERT LMS',
      userDoc: req.userDoc,
      assignments: assignmentsWithCounts,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error loading teacher homework:', error);
    res.render('homework/manage', {
      title: 'Manage Assignments - NCERT LMS',
      userDoc: req.userDoc,
      assignments: [],
      error: 'Failed to load assignments.'
    });
  }
};

// GET /homework/create - Show create assignment form
exports.getCreateAssignment = async (req, res) => {
  try {
    const classesSnap = await db.collection('classes').get();
    const classes = classesSnap.docs.map(doc => doc.data());

    const coursesSnap = await db.collection('courses').where('createdBy', '==', req.userDoc.uid).get();
    const courses = coursesSnap.docs.map(doc => doc.data());

    res.render('homework/create', {
      title: 'Create Assignment - NCERT LMS',
      userDoc: req.userDoc,
      classes,
      courses,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error loading create assignment form:', error);
    res.redirect('/homework/manage?error=Failed+to+load+form.');
  }
};

// POST /homework/create - Create assignment
exports.postCreateAssignment = async (req, res) => {
  const { title, description, courseId, classId, dueDate, maxMarks, allowLateSubmission } = req.body;

  if (!title || !dueDate) {
    return res.redirect('/homework/create?error=Title+and+due+date+are+required.');
  }

  try {
    let attachmentUrl = null;
    let attachmentName = null;

    if (req.file) {
      const { bucket } = require('../config/firebase');
      const { v4: uuidv4 } = require('uuid');
      const ext = req.file.originalname.split('.').pop();
      const remotePath = `assignments/${uuidv4()}.${ext}`;
      const fileRef = bucket.file(remotePath);
      await fileRef.save(req.file.buffer, { metadata: { contentType: req.file.mimetype } });
      await fileRef.makePublic();
      attachmentUrl = `https://storage.googleapis.com/${bucket.name}/${remotePath}`;
      attachmentName = req.file.originalname;
    }

    await homeworkService.createAssignment({
      title, description, courseId, classId, dueDate, maxMarks, allowLateSubmission,
      attachmentUrl, attachmentName,
      createdBy: req.userDoc.uid
    });

    res.redirect('/homework/manage?success=Assignment+created+successfully.');
  } catch (error) {
    console.error('Error creating assignment:', error);
    res.redirect('/homework/create?error=Failed+to+create+assignment.');
  }
};

// GET /homework/:id/submissions - View submissions for an assignment
exports.getAssignmentSubmissions = async (req, res) => {
  const { id } = req.params;
  try {
    const assignment = await homeworkService.getAssignment(id);
    if (!assignment) {
      return res.redirect('/homework/manage?error=Assignment+not+found.');
    }
    
    const submissions = await homeworkService.getSubmissions({ assignmentId: id });

    res.render('homework/submissions', {
      title: `Submissions - ${assignment.title}`,
      userDoc: req.userDoc,
      assignment,
      submissions,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error loading submissions:', error);
    res.redirect('/homework/manage?error=Failed+to+load+submissions.');
  }
};

// POST /homework/grade/:submissionId - Grade a submission
exports.postGradeSubmission = async (req, res) => {
  const { submissionId } = req.params;
  const { marks, feedback, assignmentId } = req.body;

  try {
    await homeworkService.gradeSubmission(submissionId, {
      marks,
      feedback,
      gradedBy: req.userDoc.uid
    });

    res.redirect(`/homework/${assignmentId}/submissions?success=Submission+graded+successfully.`);
  } catch (error) {
    console.error('Error grading submission:', error);
    res.redirect(`/homework/${assignmentId}/submissions?error=Failed+to+grade+submission.`);
  }
};

// POST /homework/:id/delete - Delete assignment
exports.postDeleteAssignment = async (req, res) => {
  const { id } = req.params;
  try {
    await homeworkService.deleteAssignment(id);
    res.redirect('/homework/manage?success=Assignment+deleted.');
  } catch (error) {
    console.error('Error deleting assignment:', error);
    res.redirect('/homework/manage?error=Failed+to+delete+assignment.');
  }
};

// ======================= STUDENT ACTIONS =======================

// GET /homework - List published assignments for student
exports.getStudentHomework = async (req, res) => {
  try {
    const assignments = await homeworkService.getAssignments({ status: 'published' });

    // Check which ones student has submitted
    const assignmentsWithStatus = await Promise.all(assignments.map(async (a) => {
      const mySubmission = await homeworkService.getStudentSubmission(a.id, req.userDoc.uid);
      return {
        ...a,
        submitted: !!mySubmission,
        submission: mySubmission
      };
    }));

    res.render('homework/student-list', {
      title: 'My Homework - NCERT LMS',
      userDoc: req.userDoc,
      assignments: assignmentsWithStatus,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error loading student homework:', error);
    res.render('homework/student-list', {
      title: 'My Homework - NCERT LMS',
      userDoc: req.userDoc,
      assignments: [],
      error: 'Failed to load assignments.'
    });
  }
};

// GET /homework/:id/submit - Show submission form
exports.getSubmitAssignment = async (req, res) => {
  const { id } = req.params;
  try {
    const assignment = await homeworkService.getAssignment(id);
    if (!assignment) {
      return res.redirect('/homework?error=Assignment+not+found.');
    }

    const existing = await homeworkService.getStudentSubmission(id, req.userDoc.uid);

    res.render('homework/submit', {
      title: `Submit: ${assignment.title}`,
      userDoc: req.userDoc,
      assignment,
      existing,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error loading submit form:', error);
    res.redirect('/homework?error=Failed+to+load+assignment.');
  }
};

// POST /homework/:id/submit - Submit assignment
exports.postSubmitAssignment = async (req, res) => {
  const { id } = req.params;
  const { note } = req.body;

  try {
    const assignment = await homeworkService.getAssignment(id);
    if (!assignment) {
      return res.redirect('/homework?error=Assignment+not+found.');
    }

    // Check for duplicate submission
    const existing = await homeworkService.getStudentSubmission(id, req.userDoc.uid);
    if (existing) {
      return res.redirect(`/homework/${id}/submit?error=You+have+already+submitted+this+assignment.`);
    }

    await homeworkService.submitAssignment({
      assignmentId: id,
      studentId: req.userDoc.uid,
      studentName: req.userDoc.fullName,
      note
    }, req.file);

    res.redirect('/homework?success=Assignment+submitted+successfully.');
  } catch (error) {
    console.error('Error submitting assignment:', error);
    res.redirect(`/homework/${id}/submit?error=Failed+to+submit+assignment.`);
  }
};
