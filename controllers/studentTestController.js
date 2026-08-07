/**
 * Student Test Controller
 * Handles student test listings, start/resume logic, randomization, autosaving, and history.
 */

const { db } = require('../config/firebase');
const { getTest, getTestQuestions } = require('../utils/testHelpers');

// Categories list
const PREDEFINED_CATEGORIES = [
  'Mathematics', 'Science', 'Physics', 'Chemistry', 'Biology', 'English', 
  'Social Science', 'History', 'Geography', 'Political Science', 'Economics', 
  'Computer Science', 'Hindi', 'Sanskrit'
];

// Helper to shuffle arrays (for randomization)
const shuffleArray = (array) => {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

// Retrieve list of published testzes for students
exports.getTestList = async (req, res) => {
  const { category, difficulty, search } = req.query;

  try {
    let query = db.collection('testzes').where('status', '==', 'published');

    if (category) query = query.where('category', '==', category);
    if (difficulty) query = query.where('difficulty', '==', difficulty);

    const testSnap = await query.get();
    let testzes = testSnap.docs.map(doc => doc.data());

    if (search) {
      const keyword = search.toLowerCase();
      testzes = testzes.filter(q => q.title.toLowerCase().includes(keyword) || q.description.toLowerCase().includes(keyword));
    }

    res.render('test-list', {
      title: 'Browse Testzes - NCERT LMS',
      testzes,
      categories: PREDEFINED_CATEGORIES,
      filters: { category, difficulty, search },
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error loading test list:', error);
    res.redirect('/student/dashboard?error=Failed+to+load+test+list.');
  }
};

// View specific test rules, availability, and attempts left
exports.getTestDetails = async (req, res) => {
  const testId = req.params.id;
  const studentId = req.userDoc.uid;

  try {
    const test = await getTest(testId);
    if (!test || test.status !== 'published') {
      return res.redirect('/student/test/test-list?error=Test+not+found.');
    }

    // Fetch test questions count
    const questions = await getTestQuestions(testId);
    const questionsCount = questions.length;

    // Check attempts made so far
    const attemptsSnap = await db.collection('testResults')
      .where('testId', '==', testId)
      .where('studentId', '==', studentId)
      .get();
    
    const attemptsCount = attemptsSnap.size;

    res.render('test-details', {
      title: `${test.title} - Details`,
      test,
      questionsCount,
      attemptsCount,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error fetching test details:', error);
    res.redirect('/student/test/test-list?error=Failed+to+load+test+details.');
  }
};

// Start a new attempt or resume a started one
exports.startOrResumeAttempt = async (req, res) => {
  const testId = req.params.id;
  const studentId = req.userDoc.uid;
  const now = new Date();

  try {
    const test = await getTest(testId);
    if (!test || test.status !== 'published') {
      return res.redirect('/student/test/test-list?error=Test+not+found.');
    }

    // 1. Verify availability dates
    if (test.startDate && now < new Date(test.startDate)) {
      return res.redirect(`/student/test/details/${testId}?error=Test+is+not+available+yet.`);
    }
    if (test.endDate && now > new Date(test.endDate)) {
      return res.redirect(`/student/test/details/${testId}?error=Test+availability+has+expired.`);
    }

    // 2. Query attempts made
    const resultsSnap = await db.collection('testResults')
      .where('testId', '==', testId)
      .where('studentId', '==', studentId)
      .get();

    const attemptsCount = resultsSnap.size;

    // 3. Query if there is an unfinished active attempt (status == 'started')
    const activeAttemptSnap = await db.collection('testAttempts')
      .where('testId', '==', testId)
      .where('studentId', '==', studentId)
      .where('status', '==', 'started')
      .limit(1)
      .get();

    let attemptData;
    let questions = await getTestQuestions(testId);

    if (questions.length === 0) {
      return res.redirect(`/student/test/details/${testId}?error=This+test+has+no+questions+yet.`);
    }

    if (!activeAttemptSnap.empty) {
      // Unfinished attempt exists
      const activeDoc = activeAttemptSnap.docs[0];
      attemptData = activeDoc.data();

      // Check if time limit is exceeded
      if (test.timeLimit > 0) {
        const startMs = new Date(attemptData.startTime).getTime();
        const elapsedMinutes = (now.getTime() - startMs) / (1000 * 60);
        if (elapsedMinutes >= test.timeLimit) {
          // Time expired, redirect to submit screen or prompt score evaluation
          return res.redirect(`/student/test/details/${testId}?error=Previous+attempt+timed+out.+Please+refresh+to+evaluate.`);
        }
      }

      if (!test.allowResume) {
        return res.redirect(`/student/test/details/${testId}?error=Resume+is+not+allowed+for+this+test.`);
      }
    } else {
      // Start a new attempt
      if (test.maxAttempts > 0 && attemptsCount >= test.maxAttempts) {
        return res.redirect(`/student/test/details/${testId}?error=Maximum+attempts+reached.`);
      }

      const attemptRef = db.collection('testAttempts').doc();
      attemptData = {
        attemptId: attemptRef.id,
        testId,
        studentId,
        attemptNumber: attemptsCount + 1,
        startTime: now,
        answers: {},
        status: 'started',
        updatedAt: now
      };

      await attemptRef.set(attemptData);
    }

    // Apply Randomization if set (only when running, not archived)
    if (test.randomizeQuestions) {
      questions = shuffleArray(questions);
    }
    if (test.randomizeOptions) {
      questions = questions.map(q => {
        if (q.type !== 'boolean') {
          return {
            ...q,
            options: shuffleArray(q.options)
          };
        }
        return q;
      });
    }

    // Remove correct answers from questions so student cannot inspect payload source
    const sanitizedQuestions = questions.map(q => {
      const { correctAnswer, explanation, ...rest } = q;
      return rest;
    });

    res.render('test-player', {
      title: `Attempting ${test.title}`,
      test,
      questions: sanitizedQuestions,
      attempt: attemptData
    });
  } catch (error) {
    console.error('Error starting attempt:', error);
    res.redirect(`/student/test/details/${testId}?error=Failed+to+start+test.`);
  }
};

// AJAX endpoint to save attempt answers every 30 seconds
exports.autosaveProgress = async (req, res) => {
  const { attemptId, answers } = req.body;

  if (!attemptId) {
    return res.status(400).json({ error: 'Missing attempt ID' });
  }

  try {
    const attemptDocRef = db.collection('testAttempts').doc(attemptId);
    const attemptDoc = await attemptDocRef.get();

    if (!attemptDoc.exists) {
      return res.status(404).json({ error: 'Attempt not found' });
    }

    const attempt = attemptDoc.data();
    if (attempt.status !== 'started') {
      return res.status(400).json({ error: 'Attempt already finalized' });
    }

    await attemptDocRef.update({
      answers: answers || {},
      updatedAt: new Date()
    });

    return res.json({ status: 'success', message: 'Progress saved successfully.' });
  } catch (error) {
    console.error('Autosave progress failed:', error);
    return res.status(500).json({ error: 'Autosave database error.' });
  }
};

// Retrieve student's personal attempt history
exports.getAttemptHistory = async (req, res) => {
  const studentId = req.userDoc.uid;
  try {
    const resultsSnap = await db.collection('testResults')
      .where('studentId', '==', studentId)
      .get();

    const results = resultsSnap.docs.map(doc => doc.data());
    results.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
    
    // Map Test Titles to results
    const testIds = [...new Set(results.map(r => r.testId))];
    const testMap = {};
    
    if (testIds.length > 0) {
      const qSnap = await db.collection('testzes')
        .where('testId', 'in', testIds)
        .get();
      
      qSnap.docs.forEach(doc => {
        testMap[doc.id] = doc.data();
      });
    }

    const mappedResults = results.map(r => ({
      ...r,
      testTitle: testMap[r.testId] ? testMap[r.testId].title : 'Unknown Test',
      testCategory: testMap[r.testId] ? testMap[r.testId].category : 'N/A'
    }));

    res.render('student/test-history', {
      title: 'My Test History - NCERT LMS',
      results: mappedResults
    });
  } catch (error) {
    console.error('Error fetching history:', error);
    res.redirect('/student/dashboard?error=Failed+to+load+history.');
  }
};
