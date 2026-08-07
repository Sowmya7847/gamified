/**
 * Teacher Test Controller
 * Handles test settings configuration, Question Bank creation, question assignment, and statistics.
 */

const { db, admin } = require('../config/firebase');
const { getTest, getTestQuestions } = require('../utils/testHelpers');

// Categories list
const PREDEFINED_CATEGORIES = [
  'Mathematics', 'Science', 'Physics', 'Chemistry', 'Biology', 'English', 
  'Social Science', 'History', 'Geography', 'Political Science', 'Economics', 
  'Computer Science', 'Hindi', 'Sanskrit'
];

// List tests created by this teacher
exports.listTests = async (req, res) => {
  try {
    const teacherId = req.userDoc.uid;
    const testsSnap = await db.collection('tests')
      .where('createdBy', '==', teacherId)
      .get();

    const tests = testsSnap.docs.map(doc => doc.data());
    tests.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    res.render('teacher/test-list', {
      title: 'My tests - NCERT LMS',
      tests,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error fetching teacher tests:', error);
    res.redirect('/teacher/dashboard?error=Failed+to+load+tests.');
  }
};

// Render create test form
exports.getCreateTest = (req, res) => {
  res.render('teacher/create-test', {
    title: 'Create Test - NCERT LMS',
    categories: PREDEFINED_CATEGORIES,
    error: null
  });
};

// Handle test creation
exports.postCreateTest = async (req, res) => {
  const teacherId = req.userDoc.uid;
  const {
    title, description, category, customCategory, difficulty,
    timeLimit, passingMarks, maxAttempts, randomizeQuestions,
    randomizeOptions, showCorrectAnswers, showExplanations,
    showFinalScore, allowResume, startDate, endDate, targetClass
  } = req.body;

  const testCategory = category === 'Custom' ? customCategory : category;

  // Validation
  if (!title || !description || !testCategory || !difficulty) {
    return res.render('teacher/create-test', {
      title: 'Create Test - NCERT LMS',
      categories: PREDEFINED_CATEGORIES,
      error: 'Title, description, category, and difficulty are required fields.'
    });
  }

  const parsedTimeLimit = Number(timeLimit) || 0;
  const parsedPassingMarks = Number(passingMarks) || 50;
  const parsedMaxAttempts = Number(maxAttempts) || 0;

  if (parsedTimeLimit < 0 || parsedPassingMarks < 0 || parsedMaxAttempts < 0) {
    return res.render('teacher/create-test', {
      title: 'Create Test - NCERT LMS',
      categories: PREDEFINED_CATEGORIES,
      error: 'Time limit, passing marks, and attempts must be positive values.'
    });
  }

  try {
    // Check for duplicate test titles for this teacher
    const dupCheck = await db.collection('tests')
      .where('createdBy', '==', teacherId)
      .where('title', '==', title.trim())
      .get();

    if (!dupCheck.empty) {
      return res.render('teacher/create-test', {
        title: 'Create Test - NCERT LMS',
        categories: PREDEFINED_CATEGORIES,
        error: 'You already have a test with this title. Please use a unique title.'
      });
    }

    const testRef = db.collection('tests').doc();
    const testId = testRef.id;

    const testData = {
      testId,
      title: title.trim(),
      description: description.trim(),
      category: testCategory,
      difficulty,
      timeLimit: parsedTimeLimit,
      passingMarks: parsedPassingMarks,
      maxAttempts: parsedMaxAttempts,
      randomizeQuestions: randomizeQuestions === 'true',
      randomizeOptions: randomizeOptions === 'true',
      showCorrectAnswers: showCorrectAnswers === 'true',
      showExplanations: showExplanations === 'true',
      showFinalScore: showFinalScore === 'true',
      allowResume: allowResume === 'true',
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      targetClass: targetClass || 'All',
      createdBy: teacherId,
      createdAt: new Date(),
      updatedAt: new Date(),
      status: 'draft'
    };

    await testRef.set(testData);
    res.redirect(`/teacher/test/questions/${testId}?success=Test+created.+Now+add+questions.`);
  } catch (error) {
    console.error('Create test error:', error);
    res.render('teacher/create-test', {
      title: 'Create Test - NCERT LMS',
      categories: PREDEFINED_CATEGORIES,
      error: 'Error creating test: ' + error.message
    });
  }
};

// Render edit test form
exports.getEditTest = async (req, res) => {
  const testId = req.params.id;
  try {
    const test = await getTest(testId);
    if (!test || test.createdBy !== req.userDoc.uid) {
      return res.redirect('/teacher/test/test-list?error=Test+not+found.');
    }

    res.render('teacher/edit-test', {
      title: 'Edit Test - NCERT LMS',
      test,
      categories: PREDEFINED_CATEGORIES,
      error: null
    });
  } catch (error) {
    console.error('Edit test loading error:', error);
    res.redirect('/teacher/test/test-list?error=Error+loading+test.');
  }
};

// Handle test editing
exports.postEditTest = async (req, res) => {
  const testId = req.params.id;
  const teacherId = req.userDoc.uid;
  
  const {
    title, description, category, customCategory, difficulty,
    timeLimit, passingMarks, maxAttempts, randomizeQuestions,
    randomizeOptions, showCorrectAnswers, showExplanations,
    showFinalScore, allowResume, startDate, endDate, targetClass
  } = req.body;

  const testCategory = category === 'Custom' ? customCategory : category;

  try {
    const test = await getTest(testId);
    if (!test || test.createdBy !== teacherId) {
      return res.redirect('/teacher/test/test-list?error=Unauthorized.');
    }

    // Validation
    if (!title || !description || !testCategory || !difficulty) {
      return res.render('teacher/edit-test', {
        title: 'Edit Test - NCERT LMS',
        test,
        categories: PREDEFINED_CATEGORIES,
        error: 'Title, description, category, and difficulty are required.'
      });
    }

    // Check duplicate title (excluding this test)
    const dupCheck = await db.collection('tests')
      .where('createdBy', '==', teacherId)
      .where('title', '==', title.trim())
      .get();

    const duplicates = dupCheck.docs.filter(doc => doc.id !== testId);
    if (duplicates.length > 0) {
      return res.render('teacher/edit-test', {
        title: 'Edit Test - NCERT LMS',
        test,
        categories: PREDEFINED_CATEGORIES,
        error: 'Another test already uses this title. Please choose a unique title.'
      });
    }

    await db.collection('tests').doc(testId).update({
      title: title.trim(),
      description: description.trim(),
      category: testCategory,
      difficulty,
      timeLimit: Number(timeLimit) || 0,
      passingMarks: Number(passingMarks) || 50,
      maxAttempts: Number(maxAttempts) || 0,
      randomizeQuestions: randomizeQuestions === 'true',
      randomizeOptions: randomizeOptions === 'true',
      showCorrectAnswers: showCorrectAnswers === 'true',
      showExplanations: showExplanations === 'true',
      showFinalScore: showFinalScore === 'true',
      allowResume: allowResume === 'true',
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      targetClass: targetClass || 'All',
      updatedAt: new Date()
    });

    res.redirect('/teacher/test/test-list?success=Test+settings+updated+successfully.');
  } catch (error) {
    console.error('Update test error:', error);
    res.redirect(`/teacher/test/edit-test/${testId}?error=Error+updating+settings.`);
  }
};

// Toggle publish status (Draft -> Published and vice-versa)
exports.togglePublishTest = async (req, res) => {
  const testId = req.params.id;
  try {
    const test = await getTest(testId);
    if (!test || test.createdBy !== req.userDoc.uid) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const newStatus = test.status === 'published' ? 'draft' : 'published';
    
    // Safety check: Cannot publish an empty test
    if (newStatus === 'published') {
      const questions = await getTestQuestions(testId);
      if (questions.length === 0) {
        return res.redirect('/teacher/test/test-list?error=Cannot+publish+an+empty+test.+Add+questions+first.');
      }
    }

    await db.collection('tests').doc(testId).update({
      status: newStatus,
      updatedAt: new Date()
    });

    res.redirect(`/teacher/test/test-list?success=Test+${newStatus === 'published' ? 'published' : 'unpublished'}+successfully.`);
  } catch (error) {
    console.error('Toggle publish error:', error);
    res.redirect('/teacher/test/test-list?error=Error+updating+publish+status.');
  }
};

// Duplicate an existing test
exports.duplicateTest = async (req, res) => {
  const testId = req.params.id;
  const teacherId = req.userDoc.uid;
  try {
    const originalTest = await getTest(testId);
    if (!originalTest || originalTest.createdBy !== teacherId) {
      return res.redirect('/teacher/test/test-list?error=Test+not+found.');
    }

    const newTestRef = db.collection('tests').doc();
    const newTestId = newTestRef.id;

    // 1. Copy Test settings
    const copiedTest = {
      ...originalTest,
      testId: newTestId,
      title: `${originalTest.title} (Copy)`,
      status: 'draft',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await newTestRef.set(copiedTest);

    // 2. Copy question assignments via Batch Write
    const qqSnap = await db.collection('testQuestions')
      .where('testId', '==', testId)
      .get();

    if (!qqSnap.empty) {
      const batch = db.batch();
      qqSnap.docs.forEach(doc => {
        const newQqRef = db.collection('testQuestions').doc();
        batch.set(newQqRef, {
          testQuestionId: newQqRef.id,
          testId: newTestId,
          questionId: doc.data().questionId,
          order: doc.data().order,
          createdAt: new Date()
        });
      });
      await batch.commit();
    }

    res.redirect('/teacher/test/test-list?success=Test+duplicated+as+draft.');
  } catch (error) {
    console.error('Duplicate test error:', error);
    res.redirect('/teacher/test/test-list?error=Failed+to+duplicate+test.');
  }
};

// Delete a test and its questions associations
exports.deleteTest = async (req, res) => {
  const testId = req.params.id;
  try {
    const test = await getTest(testId);
    if (!test || test.createdBy !== req.userDoc.uid) {
      return res.redirect('/teacher/test/test-list?error=Unauthorized.');
    }

    const batch = db.batch();
    
    // Delete test document
    batch.delete(db.collection('tests').doc(testId));

    // Delete all linked mappings in testQuestions
    const qqSnap = await db.collection('testQuestions')
      .where('testId', '==', testId)
      .get();

    qqSnap.docs.forEach(doc => {
      batch.delete(doc.ref);
    });

    await batch.commit();
    res.redirect('/teacher/test/test-list?success=Test+deleted+successfully.');
  } catch (error) {
    console.error('Delete test error:', error);
    res.redirect('/teacher/test/test-list?error=Failed+to+delete+test.');
  }
};

// Render Question manager list for a specific test
exports.manageQuestions = async (req, res) => {
  const testId = req.params.id;
  try {
    const test = await getTest(testId);
    if (!test || test.createdBy !== req.userDoc.uid) {
      return res.redirect('/teacher/test/test-list?error=Test+not+found.');
    }

    const testQuestions = await getTestQuestions(testId);
    
    // Fetch all questions from the questions created by this teacher for reuse selection
    // Filter by the test's category and difficulty to ensure relevance
    const qbSnap = await db.collection('questions')
      .where('createdBy', '==', req.userDoc.uid)
      .get();

    const bankQuestions = qbSnap.docs
      .map(doc => doc.data())
      .filter(q => q.category === test.category && q.difficulty === test.difficulty);

    res.render('teacher/question-manager', {
      title: `Manage Questions - ${test.title}`,
      test,
      testQuestions,
      bankQuestions,
      categories: PREDEFINED_CATEGORIES,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error loading question manager:', error);
    res.redirect('/teacher/test/test-list?error=Error+loading+question+manager.');
  }
};

// Create a new question and assign it directly to a test in one operation (Firestore Transaction)
exports.addNewQuestionToTest = async (req, res) => {
  const testId = req.params.id;
  const teacherId = req.userDoc.uid;
  const { question, type, options, correctAnswer, explanation, marks } = req.body;

  // Validation checks
  if (!question || !type || !correctAnswer || !marks) {
    return res.redirect(`/teacher/test/questions/${testId}?error=Missing+required+question+fields.`);
  }

  let formattedOptions = [];
  let parsedCorrectAnswer;

  if (type === 'boolean') {
    formattedOptions = ['True', 'False'];
    parsedCorrectAnswer = correctAnswer; // 'True' or 'False'
  } else {
    // MCQ or Multi-select: parse options array
    if (!options || !Array.isArray(options) || options.filter(o => o.trim()).length < 2) {
      return res.redirect(`/teacher/test/questions/${testId}?error=Multiple+choice+questions+require+at+least+2+options.`);
    }
    formattedOptions = options.map(o => o.trim()).filter(o => o);

    if (type === 'multiple') {
      // Correct answer is expected to be an array of selected options
      parsedCorrectAnswer = Array.isArray(correctAnswer) ? correctAnswer : [correctAnswer];
      if (parsedCorrectAnswer.length === 0) {
        return res.redirect(`/teacher/test/questions/${testId}?error=Please+select+at+least+one+correct+answer.`);
      }
    } else {
      parsedCorrectAnswer = correctAnswer; // single string option
    }
  }

  try {
    const test = await getTest(testId);
    if (!test || test.createdBy !== teacherId) {
      return res.redirect('/teacher/test/test-list?error=Test+not+found.');
    }

    const qbRef = db.collection('questions').doc();
    const qId = qbRef.id;

    const newQuestion = {
      questionId: qId,
      question: question.trim(),
      category: test.category,
      difficulty: test.difficulty,
      type,
      options: formattedOptions,
      correctAnswer: parsedCorrectAnswer,
      explanation: explanation ? explanation.trim() : '',
      marks: Number(marks) || 10,
      image: null,
      createdBy: teacherId,
      createdAt: new Date()
    };

    // Run transaction to ensure question is created in bank AND assigned to test
    await db.runTransaction(async (transaction) => {
      // 1. Write to Question Bank
      transaction.set(qbRef, newQuestion);

      // 2. Fetch current questions count to set order
      const qqSnap = await db.collection('testQuestions')
        .where('testId', '==', testId)
        .get();

      const newOrder = qqSnap.size + 1;
      const qqRef = db.collection('testQuestions').doc();
      
      // 3. Write mapping document
      transaction.set(qqRef, {
        testQuestionId: qqRef.id,
        testId,
        questionId: qId,
        order: newOrder,
        createdAt: new Date()
      });
    });

    res.redirect(`/teacher/test/questions/${testId}?success=Question+created+and+assigned+successfully.`);
  } catch (error) {
    console.error('Add question transaction failed:', error);
    res.redirect(`/teacher/test/questions/${testId}?error=Failed+to+save+question.`);
  }
};

// Add existing questions from the Question Bank to a test
exports.addQuestionsFromBank = async (req, res) => {
  const testId = req.params.id;
  const { questionIds } = req.body; // array of IDs

  if (!questionIds || (Array.isArray(questionIds) && questionIds.length === 0)) {
    return res.redirect(`/teacher/test/questions/${testId}?error=No+questions+selected.`);
  }

  const ids = Array.isArray(questionIds) ? questionIds : [questionIds];

  try {
    // Fetch current order count
    const qqSnap = await db.collection('testQuestions')
      .where('testId', '==', testId)
      .get();
    
    let currentOrder = qqSnap.size;
    const batch = db.batch();

    // Check already linked question IDs to avoid duplicates
    const linkedIds = qqSnap.docs.map(doc => doc.data().questionId);

    ids.forEach(qId => {
      if (!linkedIds.includes(qId)) {
        currentOrder++;
        const qqRef = db.collection('testQuestions').doc();
        batch.set(qqRef, {
          testQuestionId: qqRef.id,
          testId,
          questionId: qId,
          order: currentOrder,
          createdAt: new Date()
        });
      }
    });

    await batch.commit();
    res.redirect(`/teacher/test/questions/${testId}?success=Questions+added+from+bank.`);
  } catch (error) {
    console.error('Assign bank questions error:', error);
    res.redirect(`/teacher/test/questions/${testId}?error=Failed+to+assign+selected+questions.`);
  }
};

// Remove a question association from a test (Does not delete it from the bank!)
exports.removeQuestionFromTest = async (req, res) => {
  const testId = req.params.id;
  const qId = req.params.qId; // questionId
  try {
    const qqSnap = await db.collection('testQuestions')
      .where('testId', '==', testId)
      .where('questionId', '==', qId)
      .limit(1)
      .get();

    if (qqSnap.empty) {
      return res.redirect(`/teacher/test/questions/${testId}?error=Question+association+not+found.`);
    }

    await qqSnap.docs[0].ref.delete();
    res.redirect(`/teacher/test/questions/${testId}?success=Question+removed+from+test.`);
  } catch (error) {
    console.error('Remove question error:', error);
    res.redirect(`/teacher/test/questions/${testId}?error=Failed+to+remove+question.`);
  }
};

// Edit a question parameters inside a test (updates it globally in the Question Bank)
exports.editTestQuestion = async (req, res) => {
  const testId = req.params.id;
  const qId = req.params.qId;
  const { question, type, options, correctAnswer, explanation, marks } = req.body;

  try {
    const qbRef = db.collection('questions').doc(qId);
    const qDoc = await qbRef.get();
    
    if (!qDoc.exists || qDoc.data().createdBy !== req.userDoc.uid) {
      return res.redirect(`/teacher/test/questions/${testId}?error=Unauthorized.`);
    }

    let formattedOptions = [];
    let parsedCorrectAnswer;

    if (type === 'boolean') {
      formattedOptions = ['True', 'False'];
      parsedCorrectAnswer = correctAnswer;
    } else {
      if (!options || !Array.isArray(options)) {
        return res.redirect(`/teacher/test/questions/${testId}?error=Options+are+required.`);
      }
      formattedOptions = options.map(o => o.trim()).filter(o => o);
      parsedCorrectAnswer = type === 'multiple' ? (Array.isArray(correctAnswer) ? correctAnswer : [correctAnswer]) : correctAnswer;
    }

    await qbRef.update({
      question: question.trim(),
      type,
      options: formattedOptions,
      correctAnswer: parsedCorrectAnswer,
      explanation: explanation ? explanation.trim() : '',
      marks: Number(marks) || 10
    });

    res.redirect(`/teacher/test/questions/${testId}?success=Question+updated+successfully.`);
  } catch (error) {
    console.error('Edit test question error:', error);
    res.redirect(`/teacher/test/questions/${testId}?error=Failed+to+update+question.`);
  }
};

// Render reusable Question Bank listing page
exports.getQuestionBank = async (req, res) => {
  const teacherId = req.userDoc.uid;
  const { category, difficulty, type, search } = req.query;

  try {
    let query = db.collection('questions').where('createdBy', '==', teacherId);

    if (category) query = query.where('category', '==', category);
    if (difficulty) query = query.where('difficulty', '==', difficulty);
    if (type) query = query.where('type', '==', type);

    const qbSnap = await query.get();
    let questions = qbSnap.docs.map(doc => doc.data());

    if (search) {
      const keyword = search.toLowerCase();
      questions = questions.filter(q => q.question.toLowerCase().includes(keyword));
    }

    res.render('teacher/question-bank', {
      title: 'Question Bank - NCERT LMS',
      questions,
      categories: PREDEFINED_CATEGORIES,
      filters: { category, difficulty, type, search },
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Question bank load error:', error);
    res.redirect('/teacher/dashboard?error=Failed+to+load+Question+Bank.');
  }
};

// Create a new standalone question inside the Question Bank
exports.createBankQuestion = async (req, res) => {
  const teacherId = req.userDoc.uid;
  const { question, type, options, correctAnswer, explanation, marks, category, difficulty } = req.body;

  if (!question || !type || !correctAnswer || !marks || !category || !difficulty) {
    return res.redirect('/teacher/test/question-bank?error=Missing+required+fields.');
  }

  let formattedOptions = [];
  let parsedCorrectAnswer;

  if (type === 'boolean') {
    formattedOptions = ['True', 'False'];
    parsedCorrectAnswer = correctAnswer;
  } else {
    if (!options || !Array.isArray(options) || options.filter(o => o.trim()).length < 2) {
      return res.redirect('/teacher/test/question-bank?error=MCQ+questions+require+at+least+2+options.');
    }
    formattedOptions = options.map(o => o.trim()).filter(o => o);
    parsedCorrectAnswer = type === 'multiple' ? (Array.isArray(correctAnswer) ? correctAnswer : [correctAnswer]) : correctAnswer;
  }

  try {
    const qbRef = db.collection('questions').doc();
    const qId = qbRef.id;

    await qbRef.set({
      questionId: qId,
      question: question.trim(),
      category,
      difficulty,
      type,
      options: formattedOptions,
      correctAnswer: parsedCorrectAnswer,
      explanation: explanation ? explanation.trim() : '',
      marks: Number(marks) || 10,
      image: null,
      createdBy: teacherId,
      createdAt: new Date()
    });

    res.redirect('/teacher/test/question-bank?success=Standalone+question+added+to+bank.');
  } catch (error) {
    console.error('Create bank question error:', error);
    res.redirect('/teacher/test/question-bank?error=Failed+to+create+question.');
  }
};

// Edit a question inside the Question Bank
exports.editBankQuestion = async (req, res) => {
  const qId = req.params.qId;
  const { question, type, options, correctAnswer, explanation, marks, category, difficulty } = req.body;

  try {
    const qbRef = db.collection('questions').doc(qId);
    const qDoc = await qbRef.get();
    
    if (!qDoc.exists || qDoc.data().createdBy !== req.userDoc.uid) {
      return res.redirect('/teacher/test/question-bank?error=Unauthorized.');
    }

    let formattedOptions = [];
    let parsedCorrectAnswer;

    if (type === 'boolean') {
      formattedOptions = ['True', 'False'];
      parsedCorrectAnswer = correctAnswer;
    } else {
      formattedOptions = options.map(o => o.trim()).filter(o => o);
      parsedCorrectAnswer = type === 'multiple' ? (Array.isArray(correctAnswer) ? correctAnswer : [correctAnswer]) : correctAnswer;
    }

    await qbRef.update({
      question: question.trim(),
      type,
      options: formattedOptions,
      correctAnswer: parsedCorrectAnswer,
      explanation: explanation ? explanation.trim() : '',
      marks: Number(marks) || 10,
      category,
      difficulty
    });

    res.redirect('/teacher/test/question-bank?success=Question+updated+in+bank.');
  } catch (error) {
    console.error('Edit bank question error:', error);
    res.redirect('/teacher/test/question-bank?error=Failed+to+update+question.');
  }
};

// Archive/Delete a question in the Question Bank (Also removes all assignments)
exports.archiveBankQuestion = async (req, res) => {
  const qId = req.params.qId;
  try {
    const qDoc = await db.collection('questions').doc(qId).get();
    if (!qDoc.exists || qDoc.data().createdBy !== req.userDoc.uid) {
      return res.redirect('/teacher/test/question-bank?error=Unauthorized.');
    }

    const batch = db.batch();
    
    // Delete main question Bank document
    batch.delete(db.collection('questions').doc(qId));

    // Delete mappings from testQuestions
    const qqSnap = await db.collection('testQuestions')
      .where('questionId', '==', qId)
      .get();
    
    qqSnap.docs.forEach(doc => {
      batch.delete(doc.ref);
    });

    await batch.commit();
    res.redirect('/teacher/test/question-bank?success=Question+deleted+permanently+from+bank+and+tests.');
  } catch (error) {
    console.error('Archive bank question error:', error);
    res.redirect('/teacher/test/question-bank?error=Failed+to+archive+question.');
  }
};
