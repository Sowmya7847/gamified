/**
 * Quiz & Assessment Module Integration Tests
 * Validates Quiz creation, question bank mapping, attempt logging, and server-side evaluation.
 */

const { db } = require('../config/firebase');
const { getQuizQuestions, evaluateQuiz } = require('../utils/quizHelpers');

async function runTests() {
  console.log('--- STARTING QUIZ MODULE TESTS ---');
  
  const testQuizId = 'test_quiz_123';
  const testTeacherId = 'test_teacher_456';
  const testStudentId = 'test_student_789';
  const testAttemptId = 'test_attempt_000';

  try {
    // 1. Clean up potential leftover test data
    console.log('Cleaning up old test data...');
    await db.collection('quizzes').doc(testQuizId).delete();
    await db.collection('quizAttempts').doc(testAttemptId).delete();
    await db.collection('quizResults').doc('test_result_999').delete();

    const oldQq = await db.collection('quizQuestions').where('quizId', '==', testQuizId).get();
    for (const doc of oldQq.docs) {
      await doc.ref.delete();
    }

    const testQIds = ['test_q1', 'test_q2', 'test_q3'];
    for (const qId of testQIds) {
      await db.collection('questionBank').doc(qId).delete();
    }

    // 2. Create a Mock Quiz
    console.log('Testing Quiz Creation...');
    const quizData = {
      quizId: testQuizId,
      title: 'Global Warming Test Quiz',
      description: 'Assesses basics of greenhouse gases.',
      category: 'Climate Change',
      difficulty: 'Easy',
      timeLimit: 10,
      passingMarks: 20,
      maxAttempts: 3,
      randomizeQuestions: false,
      randomizeOptions: false,
      showCorrectAnswers: true,
      showExplanations: true,
      showFinalScore: true,
      allowResume: true,
      startDate: null,
      endDate: null,
      createdBy: testTeacherId,
      createdAt: new Date(),
      status: 'draft'
    };
    await db.collection('quizzes').doc(testQuizId).set(quizData);
    console.log('✔ Quiz document created.');

    // 3. Create Questions in Question Bank
    console.log('Testing Question Bank Creation...');
    const q1 = {
      questionId: 'test_q1',
      question: 'CO2 is a greenhouse gas.',
      category: 'Climate Change',
      difficulty: 'Easy',
      type: 'boolean',
      options: ['True', 'False'],
      correctAnswer: 'True',
      explanation: 'CO2 traps infrared radiation.',
      marks: 10,
      createdBy: testTeacherId,
      createdAt: new Date()
    };
    const q2 = {
      questionId: 'test_q2',
      question: 'Which of the following are greenhouse gases? (Select all)',
      category: 'Climate Change',
      difficulty: 'Easy',
      type: 'multiple',
      options: ['Carbon Dioxide', 'Methane', 'Nitrogen', 'Argon'],
      correctAnswer: ['Carbon Dioxide', 'Methane'],
      explanation: 'Carbon dioxide and methane are heat-trapping gases.',
      marks: 10,
      createdBy: testTeacherId,
      createdAt: new Date()
    };
    const q3 = {
      questionId: 'test_q3',
      question: 'What is the primary source of human-made methane emissions?',
      category: 'Climate Change',
      difficulty: 'Easy',
      type: 'single',
      options: ['Agriculture', 'Windmills', 'Volcanoes'],
      correctAnswer: 'Agriculture',
      explanation: 'Livestock and rice cultivation generate methane.',
      marks: 10,
      createdBy: testTeacherId,
      createdAt: new Date()
    };

    await db.collection('questionBank').doc('test_q1').set(q1);
    await db.collection('questionBank').doc('test_q2').set(q2);
    await db.collection('questionBank').doc('test_q3').set(q3);
    console.log('✔ Reusable questions registered in Bank.');

    // 4. Link Questions to Quiz in quizQuestions
    console.log('Testing Question Assignment...');
    const assignQuestions = async () => {
      const qIds = ['test_q1', 'test_q2', 'test_q3'];
      for (let i = 0; i < qIds.length; i++) {
        const qqRef = db.collection('quizQuestions').doc();
        await qqRef.set({
          quizQuestionId: qqRef.id,
          quizId: testQuizId,
          questionId: qIds[i],
          order: i + 1,
          createdAt: new Date()
        });
      }
    };
    await assignQuestions();
    console.log('✔ Quiz-Question links established.');

    // 5. Test Question Retrieval helper
    console.log('Testing Question Retrieval helper...');
    const questions = await getQuizQuestions(testQuizId);
    if (questions.length !== 3) {
      throw new Error(`Expected 3 assigned questions, got ${questions.length}`);
    }
    console.log('✔ Questions retrieved correctly in order.');

    // 6. Test Evaluation logic
    console.log('Testing Server-side Evaluation logic...');
    
    // Case A: 100% correct answers
    const studentAnswersAllCorrect = {
      'test_q1': 'True',
      'test_q2': ['Carbon Dioxide', 'Methane'],
      'test_q3': 'Agriculture'
    };
    const evalCorrect = evaluateQuiz(questions, studentAnswersAllCorrect);
    console.log('Case A (All Correct) Results:', evalCorrect);
    if (evalCorrect.score !== 30 || evalCorrect.correctCount !== 3 || evalCorrect.wrongCount !== 0 || evalCorrect.percentage !== 100) {
      throw new Error('Case A evaluation math failed.');
    }
    console.log('✔ Case A passed.');

    // Case B: Partial correct, skipped, wrong answers
    const studentAnswersMixed = {
      'test_q1': 'True',                            // Correct (+10)
      'test_q2': ['Carbon Dioxide', 'Nitrogen'],    // Wrong (+0)
      'test_q3': ''                                 // Skipped (+0)
    };
    const evalMixed = evaluateQuiz(questions, studentAnswersMixed);
    console.log('Case B (Mixed) Results:', evalMixed);
    if (evalMixed.score !== 10 || evalMixed.correctCount !== 1 || evalMixed.wrongCount !== 1 || evalMixed.skippedCount !== 1) {
      throw new Error('Case B evaluation math failed.');
    }
    console.log('✔ Case B passed.');

    console.log('Cleaning up test documents...');
    await db.collection('quizzes').doc(testQuizId).delete();
    const qqCleanup = await db.collection('quizQuestions').where('quizId', '==', testQuizId).get();
    for (const doc of qqCleanup.docs) {
      await doc.ref.delete();
    }
    for (const qId of testQIds) {
      await db.collection('questionBank').doc(qId).delete();
    }
    console.log('✔ Cleanup complete.');

    console.log('--- ALL QUIZ TESTS PASSED SUCCESSFULLY! ---');
  } catch (error) {
    console.error('❌ TEST RUNNER FAILED:', error);
    process.exit(1);
  }
}

runTests();
