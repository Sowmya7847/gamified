/**
 * Student Challenge Controller
 * Handles student browse list, details, accepted states, file uploads to Storage, and submissions.
 */

const { db } = require('../config/firebase');
const { uploadFileToStorage } = require('../utils/storageHelpers');

const DEFAULT_CATEGORIES = [
  'Tree Plantation',
  'Waste Segregation',
  'Recycling',
  'Plastic-Free Living',
  'Water Conservation',
  'Energy Conservation',
  'Sustainable Transport',
  'Clean Campus',
  'Biodiversity Observation',
  'Community Awareness'
];

// Browse and filter published eco-challenges
exports.getChallengeList = async (req, res) => {
  const studentId = req.userDoc.uid;
  const { category, difficulty, search } = req.query;

  try {
    // 1. Fetch published challenges
    let query = db.collection('ecoChallenges').where('status', '==', 'published');
    if (category) query = query.where('category', '==', category);
    if (difficulty) query = query.where('difficulty', '==', difficulty);

    const challSnap = await query.get();
    let challenges = challSnap.docs.map(doc => doc.data());

    if (search) {
      const keyword = search.toLowerCase();
      challenges = challenges.filter(c => c.title.toLowerCase().includes(keyword) || c.description.toLowerCase().includes(keyword));
    }

    // 2. Fetch student accepted submissions to map status overlays
    const subSnap = await db.collection('challengeSubmissions')
      .where('studentId', '==', studentId)
      .get();
    
    const submissionsMap = {};
    subSnap.docs.forEach(doc => {
      const data = doc.data();
      submissionsMap[data.challengeId] = data;
    });

    const mappedChallenges = challenges.map(c => ({
      ...c,
      studentSubmission: submissionsMap[c.challengeId] || null
    }));

    res.render('challenge-list', {
      title: 'Eco-Challenges - EcoPlatform',
      challenges: mappedChallenges,
      categories: DEFAULT_CATEGORIES,
      filters: { category, difficulty, search },
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error fetching student challenges:', error);
    res.redirect('/student/dashboard?error=Failed+to+load+challenges.');
  }
};

// View detailed challenge description page
exports.getChallengeDetails = async (req, res) => {
  const challengeId = req.params.id;
  const studentId = req.userDoc.uid;

  try {
    const challDoc = await db.collection('ecoChallenges').doc(challengeId).get();
    if (!challDoc.exists || challDoc.data().status !== 'published') {
      return res.redirect('/student/challenge/challenge-list?error=Challenge+not+found.');
    }

    const challenge = challDoc.data();

    // Check if student accepted or submitted this challenge
    const subSnap = await db.collection('challengeSubmissions')
      .where('challengeId', '==', challengeId)
      .where('studentId', '==', studentId)
      .limit(1)
      .get();

    const submission = !subSnap.empty ? subSnap.docs[0].data() : null;

    res.render('challenge-details', {
      title: `${challenge.title} - Details`,
      challenge,
      submission,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error loading details:', error);
    res.redirect('/student/challenge/challenge-list?error=Error+loading+details.');
  }
};

// Accept a challenge (initializes submission document with 'accepted' status)
exports.acceptChallenge = async (req, res) => {
  const challengeId = req.params.id;
  const studentId = req.userDoc.uid;
  const studentName = req.userDoc.fullName || 'Eco Explorer';

  try {
    const challDoc = await db.collection('ecoChallenges').doc(challengeId).get();
    if (!challDoc.exists || challDoc.data().status !== 'published') {
      return res.redirect('/student/challenge/challenge-list?error=Challenge+not+found.');
    }

    // Check duplicate acceptance
    const dupSnap = await db.collection('challengeSubmissions')
      .where('challengeId', '==', challengeId)
      .where('studentId', '==', studentId)
      .get();

    if (!dupSnap.empty) {
      return res.redirect(`/student/challenge/details/${challengeId}?error=Challenge+already+accepted.`);
    }

    const subRef = db.collection('challengeSubmissions').doc();
    const submissionId = subRef.id;

    await subRef.set({
      submissionId,
      challengeId,
      studentId,
      studentName,
      description: '',
      files: [],
      submissionTime: null,
      status: 'accepted',
      feedback: null,
      reviewedBy: null,
      reviewedAt: null,
      pointsAwarded: 0,
      updatedAt: new Date()
    });

    res.redirect(`/student/challenge/submit/${challengeId}?success=Challenge+accepted.+Submit+your+evidence+below.`);
  } catch (error) {
    console.error('Error accepting challenge:', error);
    res.redirect(`/student/challenge/details/${challengeId}?error=Failed+to+accept+challenge.`);
  }
};

// Render submission upload form (draft mode support)
exports.getSubmitForm = async (req, res) => {
  const challengeId = req.params.id;
  const studentId = req.userDoc.uid;

  try {
    const challDoc = await db.collection('ecoChallenges').doc(challengeId).get();
    if (!challDoc.exists) {
      return res.redirect('/student/challenge/challenge-list?error=Challenge+not+found.');
    }

    const subSnap = await db.collection('challengeSubmissions')
      .where('challengeId', '==', challengeId)
      .where('studentId', '==', studentId)
      .limit(1)
      .get();

    if (subSnap.empty) {
      return res.redirect(`/student/challenge/details/${challengeId}?error=Please+accept+the+challenge+first.`);
    }

    const submission = subSnap.docs[0].data();

    // Lock if already submitted/pending/approved
    if (['pending', 'approved'].includes(submission.status)) {
      return res.redirect(`/student/challenge/submission-details/${submission.submissionId}`);
    }

    res.render('submit-challenge', {
      title: `Submit Evidence - ${challDoc.data().title}`,
      challenge: challDoc.data(),
      submission,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error loading submit form:', error);
    res.redirect('/student/challenge/challenge-list?error=Failed+to+load+submission+form.');
  }
};

// Save progress as Draft
exports.saveDraftSubmission = async (req, res) => {
  const challengeId = req.params.id;
  const studentId = req.userDoc.uid;
  const { description } = req.body;

  try {
    const subSnap = await db.collection('challengeSubmissions')
      .where('challengeId', '==', challengeId)
      .where('studentId', '==', studentId)
      .limit(1)
      .get();

    if (subSnap.empty) {
      return res.status(400).json({ error: 'Accepted submission not found.' });
    }

    const subDoc = subSnap.docs[0];
    const submissionId = subDoc.id;
    const currentData = subDoc.data();
    
    const filesArray = [...(currentData.files || [])];

    // Upload files to Storage if present
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const dest = `challenges/${challengeId}/${studentId}/${submissionId}/${Date.now()}_${file.originalname.replace(/\s+/g, '_')}`;
        const url = await uploadFileToStorage(file.buffer, dest, file.mimetype);
        
        filesArray.push({
          name: file.originalname,
          url,
          type: file.mimetype.startsWith('image/') ? 'image' : (file.mimetype.startsWith('video/') ? 'video' : 'pdf')
        });
      }
    }

    await subDoc.ref.update({
      description: description ? description.trim() : currentData.description,
      files: filesArray,
      status: 'draft',
      updatedAt: new Date()
    });

    res.redirect(`/student/challenge/submit/${challengeId}?success=Draft+saved+successfully.`);
  } catch (error) {
    console.error('Save draft error:', error);
    res.redirect(`/student/challenge/submit/${challengeId}?error=Error+saving+draft.`);
  }
};

// Submit final challenge evidence (locks edit form)
exports.submitChallenge = async (req, res) => {
  const challengeId = req.params.id;
  const studentId = req.userDoc.uid;
  const { description } = req.body;

  try {
    const subSnap = await db.collection('challengeSubmissions')
      .where('challengeId', '==', challengeId)
      .where('studentId', '==', studentId)
      .limit(1)
      .get();

    if (subSnap.empty) {
      return res.redirect(`/student/challenge/details/${challengeId}?error=No+accepted+challenge+found.`);
    }

    const subDoc = subSnap.docs[0];
    const submissionId = subDoc.id;
    const currentData = subDoc.data();

    // Validation: Empty description check
    if (!description || !description.trim()) {
      return res.redirect(`/student/challenge/submit/${challengeId}?error=Submission+description+cannot+be+empty.`);
    }

    const filesArray = [...(currentData.files || [])];

    // Upload files to Storage
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const dest = `challenges/${challengeId}/${studentId}/${submissionId}/${Date.now()}_${file.originalname.replace(/\s+/g, '_')}`;
        const url = await uploadFileToStorage(file.buffer, dest, file.mimetype);
        
        filesArray.push({
          name: file.originalname,
          url,
          type: file.mimetype.startsWith('image/') ? 'image' : (file.mimetype.startsWith('video/') ? 'video' : 'pdf')
        });
      }
    }

    // Finalize submission
    await subDoc.ref.update({
      description: description.trim(),
      files: filesArray,
      status: 'pending',
      submissionTime: new Date(),
      updatedAt: new Date()
    });

    res.redirect(`/student/challenge/submission-details/${submissionId}?success=Evidence+submitted+for+review!`);
  } catch (error) {
    console.error('Finalize submit error:', error);
    res.redirect(`/student/challenge/submit/${challengeId}?error=Failed+to+submit+challenge.`);
  }
};

// View list of student's past submissions
exports.getSubmissionHistory = async (req, res) => {
  const studentId = req.userDoc.uid;
  try {
    const subSnap = await db.collection('challengeSubmissions')
      .where('studentId', '==', studentId)
      .get();

    const submissions = subSnap.docs.map(doc => doc.data());
    // Sort in memory by updatedAt descending
    submissions.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

    // Map challenge names
    const challengeIds = [...new Set(submissions.map(s => s.challengeId))];
    const challengeMap = {};

    if (challengeIds.length > 0) {
      const challSnap = await db.collection('ecoChallenges')
        .where('challengeId', 'in', challengeIds)
        .get();
      
      challSnap.docs.forEach(doc => {
        challengeMap[doc.id] = doc.data();
      });
    }

    const mappedSubmissions = submissions.map(s => ({
      ...s,
      challengeTitle: challengeMap[s.challengeId] ? challengeMap[s.challengeId].title : 'Deleted Challenge',
      challengePoints: challengeMap[s.challengeId] ? challengeMap[s.challengeId].points : 0
    }));

    res.render('submission-history', {
      title: 'My Submissions - EcoPlatform',
      submissions: mappedSubmissions
    });
  } catch (error) {
    console.error('Error loading history:', error);
    res.redirect('/student/dashboard?error=Failed+to+load+submissions.');
  }
};

// View detailed submission review and teacher feedback
exports.getSubmissionDetails = async (req, res) => {
  const submissionId = req.params.id;
  const userId = req.userDoc.uid;
  const userRole = req.userDoc.role;

  try {
    const subDoc = await db.collection('challengeSubmissions').doc(submissionId).get();
    if (!subDoc.exists) {
      return res.redirect('/student/challenge/challenge-list?error=Submission+not+found.');
    }

    const submission = subDoc.data();
    
    // Security check: Only the student or a teacher/admin can inspect
    if (submission.studentId !== userId && userRole === 'student') {
      return res.redirect('/student/challenge/challenge-list?error=Unauthorized.');
    }

    const challDoc = await db.collection('ecoChallenges').doc(submission.challengeId).get();
    if (!challDoc.exists) {
      return res.redirect('/student/challenge/challenge-list?error=Challenge+associated+not+found.');
    }

    res.render('submission-details', {
      title: 'Submission Details - EcoPlatform',
      submission,
      challenge: challDoc.data(),
      success: req.query.success || null
    });
  } catch (error) {
    console.error('Error fetching submission details:', error);
    res.redirect('/student/challenge/challenge-list?error=Error+loading+submission+details.');
  }
};
