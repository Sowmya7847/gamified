/**
 * Teacher Challenge Controller
 * Handles challenge setups, Storage uploads, submissions grading and approvals.
 */

const { db, admin } = require('../config/firebase');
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

// List challenges created by this teacher
exports.listChallenges = async (req, res) => {
  try {
    const teacherId = req.userDoc.uid;
    const snap = await db.collection('ecoChallenges')
      .where('createdBy', '==', teacherId)
      .get();
    
    const challenges = snap.docs.map(doc => doc.data());
    // Sort in memory by createdAt descending
    challenges.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.render('teacher/challenge-list', {
      title: 'Manage Eco-Challenges - EcoPlatform',
      challenges,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error listing challenges:', error);
    res.redirect('/teacher/dashboard?error=Failed+to+load+challenges.');
  }
};

// Render create challenge form
exports.getCreateChallenge = (req, res) => {
  res.render('teacher/create-challenge', {
    title: 'Create Eco-Challenge - EcoPlatform',
    categories: DEFAULT_CATEGORIES,
    error: null
  });
};

// Handle challenge creation
exports.postCreateChallenge = async (req, res) => {
  const teacherId = req.userDoc.uid;
  const {
    title, description, category, customCategory, difficulty, points,
    instructions, startDate, endDate, deadline, estimatedDuration,
    maxParticipants, submissionType, visibility, allowResubmission, challengeType
  } = req.body;

  const challengeCategory = category === 'Custom' ? customCategory : category;

  // Validation
  if (!title || !description || !challengeCategory || !difficulty || !points) {
    return res.render('teacher/create-challenge', {
      title: 'Create Eco-Challenge - EcoPlatform',
      categories: DEFAULT_CATEGORIES,
      error: 'Title, description, category, difficulty, and points are required.'
    });
  }

  try {
    const challengeRef = db.collection('ecoChallenges').doc();
    const challengeId = challengeRef.id;

    let coverImageUrl = null;
    let attachmentUrl = null;

    // Upload cover image and attachment file to Storage
    if (req.files) {
      if (req.files.coverImage && req.files.coverImage[0]) {
        const file = req.files.coverImage[0];
        const dest = `challenges/${challengeId}/cover_${Date.now()}_${file.originalname.replace(/\s+/g, '_')}`;
        coverImageUrl = await uploadFileToStorage(file.buffer, dest, file.mimetype);
      }
      if (req.files.attachmentFile && req.files.attachmentFile[0]) {
        const file = req.files.attachmentFile[0];
        const dest = `challenges/${challengeId}/instructions_${Date.now()}_${file.originalname.replace(/\s+/g, '_')}`;
        attachmentUrl = await uploadFileToStorage(file.buffer, dest, file.mimetype);
      }
    }

    const challengeData = {
      challengeId,
      title: title.trim(),
      description: description.trim(),
      category: challengeCategory,
      difficulty,
      points: Number(points) || 100,
      instructions: instructions ? instructions.trim() : '',
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      deadline: deadline ? new Date(deadline) : null,
      estimatedDuration: estimatedDuration || '1 hour',
      coverImage: coverImageUrl,
      attachmentUrl: attachmentUrl,
      maxParticipants: Number(maxParticipants) || 0,
      submissionType: submissionType || 'image',
      status: 'draft',
      visibility: visibility || 'public',
      allowResubmission: allowResubmission === 'true',
      type: challengeType || 'individual',
      createdBy: teacherId,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await challengeRef.set(challengeData);
    res.redirect('/teacher/challenge/challenge-list?success=Eco-Challenge+created+as+draft.');
  } catch (error) {
    console.error('Create challenge error:', error);
    res.render('teacher/create-challenge', {
      title: 'Create Eco-Challenge - EcoPlatform',
      categories: DEFAULT_CATEGORIES,
      error: 'Error creating challenge: ' + error.message
    });
  }
};

// Render edit challenge form
exports.getEditChallenge = async (req, res) => {
  const challengeId = req.params.id;
  try {
    const doc = await db.collection('ecoChallenges').doc(challengeId).get();
    if (!doc.exists || doc.data().createdBy !== req.userDoc.uid) {
      return res.redirect('/teacher/challenge/challenge-list?error=Challenge+not+found.');
    }

    res.render('teacher/edit-challenge', {
      title: 'Edit Eco-Challenge - EcoPlatform',
      challenge: doc.data(),
      categories: DEFAULT_CATEGORIES,
      error: null
    });
  } catch (error) {
    console.error('Edit loading error:', error);
    res.redirect('/teacher/challenge/challenge-list?error=Error+loading+challenge.');
  }
};

// Handle edit challenge updates
exports.postEditChallenge = async (req, res) => {
  const challengeId = req.params.id;
  const teacherId = req.userDoc.uid;
  const {
    title, description, category, customCategory, difficulty, points,
    instructions, startDate, endDate, deadline, estimatedDuration,
    maxParticipants, submissionType, visibility, allowResubmission, challengeType
  } = req.body;

  const challengeCategory = category === 'Custom' ? customCategory : category;

  try {
    const docRef = db.collection('ecoChallenges').doc(challengeId);
    const challengeDoc = await docRef.get();

    if (!challengeDoc.exists || challengeDoc.data().createdBy !== teacherId) {
      return res.redirect('/teacher/challenge/challenge-list?error=Unauthorized.');
    }

    const currentData = challengeDoc.data();
    let coverImageUrl = currentData.coverImage;
    let attachmentUrl = currentData.attachmentUrl;

    // Handle new file uploads
    if (req.files) {
      if (req.files.coverImage && req.files.coverImage[0]) {
        const file = req.files.coverImage[0];
        const dest = `challenges/${challengeId}/cover_${Date.now()}_${file.originalname.replace(/\s+/g, '_')}`;
        coverImageUrl = await uploadFileToStorage(file.buffer, dest, file.mimetype);
      }
      if (req.files.attachmentFile && req.files.attachmentFile[0]) {
        const file = req.files.attachmentFile[0];
        const dest = `challenges/${challengeId}/instructions_${Date.now()}_${file.originalname.replace(/\s+/g, '_')}`;
        attachmentUrl = await uploadFileToStorage(file.buffer, dest, file.mimetype);
      }
    }

    await docRef.update({
      title: title.trim(),
      description: description.trim(),
      category: challengeCategory,
      difficulty,
      points: Number(points) || 100,
      instructions: instructions ? instructions.trim() : '',
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      deadline: deadline ? new Date(deadline) : null,
      estimatedDuration: estimatedDuration || '1 hour',
      coverImage: coverImageUrl,
      attachmentUrl: attachmentUrl,
      maxParticipants: Number(maxParticipants) || 0,
      submissionType: submissionType || 'image',
      visibility: visibility || 'public',
      allowResubmission: allowResubmission === 'true',
      type: challengeType || 'individual',
      updatedAt: new Date()
    });

    res.redirect('/teacher/challenge/challenge-list?success=Eco-Challenge+updated+successfully.');
  } catch (error) {
    console.error('Edit challenge error:', error);
    res.redirect(`/teacher/challenge/edit-challenge/${challengeId}?error=Error+updating+challenge.`);
  }
};

// Toggle publish status
exports.togglePublishChallenge = async (req, res) => {
  const challengeId = req.params.id;
  try {
    const docRef = db.collection('ecoChallenges').doc(challengeId);
    const doc = await docRef.get();

    if (!doc.exists || doc.data().createdBy !== req.userDoc.uid) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const currentStatus = doc.data().status;
    const newStatus = currentStatus === 'published' ? 'draft' : 'published';

    await docRef.update({
      status: newStatus,
      updatedAt: new Date()
    });

    res.redirect(`/teacher/challenge/challenge-list?success=Challenge+${newStatus === 'published' ? 'published' : 'unpublished'}+successfully.`);
  } catch (error) {
    console.error('Publish toggle error:', error);
    res.redirect('/teacher/challenge/challenge-list?error=Failed+to+toggle+publish.');
  }
};

// Toggle Archive status
exports.toggleArchiveChallenge = async (req, res) => {
  const challengeId = req.params.id;
  try {
    const docRef = db.collection('ecoChallenges').doc(challengeId);
    const doc = await docRef.get();

    if (!doc.exists || doc.data().createdBy !== req.userDoc.uid) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await docRef.update({
      status: 'archived',
      updatedAt: new Date()
    });

    res.redirect('/teacher/challenge/challenge-list?success=Challenge+archived.');
  } catch (error) {
    console.error('Archive error:', error);
    res.redirect('/teacher/challenge/challenge-list?error=Failed+to+archive+challenge.');
  }
};

// Duplicate Challenge settings
exports.duplicateChallenge = async (req, res) => {
  const challengeId = req.params.id;
  try {
    const origRef = db.collection('ecoChallenges').doc(challengeId);
    const origDoc = await origRef.get();

    if (!origDoc.exists || origDoc.data().createdBy !== req.userDoc.uid) {
      return res.redirect('/teacher/challenge/challenge-list?error=Unauthorized.');
    }

    const orig = origDoc.data();
    const newRef = db.collection('ecoChallenges').doc();
    const newId = newRef.id;

    const duplicated = {
      ...orig,
      challengeId: newId,
      title: `${orig.title} (Copy)`,
      status: 'draft',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await newRef.set(duplicated);
    res.redirect('/teacher/challenge/challenge-list?success=Challenge+duplicated+as+draft.');
  } catch (error) {
    console.error('Duplicate error:', error);
    res.redirect('/teacher/challenge/challenge-list?error=Failed+to+duplicate+challenge.');
  }
};

// Delete Challenge permanently
exports.deleteChallenge = async (req, res) => {
  const challengeId = req.params.id;
  try {
    const docRef = db.collection('ecoChallenges').doc(challengeId);
    const doc = await docRef.get();

    if (!doc.exists || doc.data().createdBy !== req.userDoc.uid) {
      return res.redirect('/teacher/challenge/challenge-list?error=Unauthorized.');
    }

    await docRef.delete();
    res.redirect('/teacher/challenge/challenge-list?success=Challenge+deleted+successfully.');
  } catch (error) {
    console.error('Delete error:', error);
    res.redirect('/teacher/challenge/challenge-list?error=Failed+to+delete.');
  }
};

// List submissions of challenges created by this teacher
exports.listSubmissions = async (req, res) => {
  const teacherId = req.userDoc.uid;
  try {
    // 1. Fetch teacher challenges
    const challSnap = await db.collection('ecoChallenges')
      .where('createdBy', '==', teacherId)
      .get();
    
    const challenges = challSnap.docs.map(doc => doc.data());
    const challengeIds = challenges.map(c => c.challengeId);

    let submissions = [];
    if (challengeIds.length > 0) {
      const subSnap = await db.collection('challengeSubmissions')
        .where('challengeId', 'in', challengeIds.slice(0, 30))
        .get();
      
      submissions = subSnap.docs.map(doc => doc.data());
      // Sort in memory by submissionTime descending
      submissions.sort((a, b) => new Date(b.submissionTime || b.updatedAt) - new Date(a.submissionTime || a.updatedAt));
    }

    // Map Challenge Names
    const challengeMap = {};
    challenges.forEach(c => {
      challengeMap[c.challengeId] = c;
    });

    const mappedSubmissions = submissions.map(s => ({
      ...s,
      challenge: challengeMap[s.challengeId] || null
    }));

    res.render('teacher/review-submissions', {
      title: 'Review Submissions - EcoPlatform',
      submissions: mappedSubmissions,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error fetching submissions for review:', error);
    res.redirect('/teacher/dashboard?error=Failed+to+load+submissions.');
  }
};

// Approve student submission and award EcoPoints
exports.approveSubmission = async (req, res) => {
  const submissionId = req.params.id;
  const teacherId = req.userDoc.uid;
  const { feedback, pointsAwarded } = req.body;

  try {
    const subRef = db.collection('challengeSubmissions').doc(submissionId);
    const subDoc = await subRef.get();

    if (!subDoc.exists) {
      return res.redirect('/teacher/challenge/review-submissions?error=Submission+not+found.');
    }

    const submission = subDoc.data();
    const challenge = await db.collection('ecoChallenges').doc(submission.challengeId).get();

    if (!challenge.exists || challenge.data().createdBy !== teacherId) {
      return res.redirect('/teacher/challenge/review-submissions?error=Unauthorized.');
    }

    const pointsToAward = Number(pointsAwarded) || Number(challenge.data().points) || 100;

    // Run transaction
    const userRef = db.collection('users').doc(submission.studentId);
    const progressRef = db.collection('progress').doc(`${submission.studentId}_${submission.challengeId}`);

    await db.runTransaction(async (transaction) => {
      transaction.update(subRef, {
        status: 'approved',
        feedback: feedback ? feedback.trim() : 'Excellent job!',
        pointsAwarded: pointsToAward,
        reviewedBy: teacherId,
        reviewedAt: new Date()
      });

      transaction.update(userRef, {
        ecoPoints: admin.firestore.FieldValue.increment(pointsToAward),
        challengesCompleted: admin.firestore.FieldValue.increment(1)
      });

      transaction.set(progressRef, {
        userId: submission.studentId,
        challengeId: submission.challengeId,
        status: 'completed',
        completedAt: new Date(),
        pointsAwarded: pointsToAward
      }, { merge: true });
    });

    // Award challenge completion XP to the student dynamically (Teacher Approved Submission = Challenge Points)
    try {
      const xpService = require('../services/xpService');
      await xpService.awardXp(submission.studentId, 'challengeCompletion', pointsToAward, {
        fullName: submission.studentName || 'Eco Explorer',
        description: `Approved Challenge Submission: ${challenge.data().title}. Points awarded: ${pointsToAward} XP.`
      });

      // Auto issue Challenge Completion Certificate
      try {
        const certificateService = require('../services/certificateService');
        await certificateService.issueCertificate(submission.studentId, 'challenge_completion', teacherId);
      } catch (certErr) {
        console.error('Error auto-issuing challenge completion certificate:', certErr);
      }
    } catch (xpErr) {
      console.error('Error awarding challenge approval XP:', xpErr);
    }

    res.redirect('/teacher/challenge/review-submissions?success=Submission+approved+and+points+awarded.');
  } catch (error) {
    console.error('Approval transaction error:', error);
    res.redirect('/teacher/challenge/review-submissions?error=Failed+to+approve+submission.');
  }
};

// Reject submission
exports.rejectSubmission = async (req, res) => {
  const submissionId = req.params.id;
  const { feedback } = req.body;

  try {
    const subRef = db.collection('challengeSubmissions').doc(submissionId);
    const subDoc = await subRef.get();

    if (!subDoc.exists) {
      return res.redirect('/teacher/challenge/review-submissions?error=Submission+not+found.');
    }

    await subRef.update({
      status: 'rejected',
      feedback: feedback ? feedback.trim() : 'Submission does not meet criteria.',
      reviewedBy: req.userDoc.uid,
      reviewedAt: new Date()
    });

    res.redirect('/teacher/challenge/review-submissions?success=Submission+rejected.');
  } catch (error) {
    console.error('Reject submission error:', error);
    res.redirect('/teacher/challenge/review-submissions?error=Failed+to+reject+submission.');
  }
};

// Request resubmission
exports.requestResubmission = async (req, res) => {
  const submissionId = req.params.id;
  const { feedback } = req.body;

  if (!feedback) {
    return res.redirect('/teacher/challenge/review-submissions?error=Feedback+is+required+to+request+resubmission.');
  }

  try {
    const subRef = db.collection('challengeSubmissions').doc(submissionId);
    const subDoc = await subRef.get();

    if (!subDoc.exists) {
      return res.redirect('/teacher/challenge/review-submissions?error=Submission+not+found.');
    }

    await subRef.update({
      status: 'resubmit_requested',
      feedback: feedback.trim(),
      reviewedBy: req.userDoc.uid,
      reviewedAt: new Date()
    });

    res.redirect('/teacher/challenge/review-submissions?success=Resubmission+requested.');
  } catch (error) {
    console.error('Resubmit request error:', error);
    res.redirect('/teacher/challenge/review-submissions?error=Failed+to+request+resubmission.');
  }
};
