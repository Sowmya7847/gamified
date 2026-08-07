/**
 * Test Helper Utilities
 * Exposes core queries, server evaluation, and stats mapping.
 */

const { db } = require('../config/firebase');

/**
 * Fetch a single test metadata from Firestore.
 */
const getTest = async (testId) => {
  const testDoc = await db.collection('tests').doc(testId).get();
  return testDoc.exists ? testDoc.data() : null;
};

/**
 * Fetch all questions associated with a test, ordered by their order field.
 */
const getTestQuestions = async (testId) => {
  const tqSnap = await db.collection('testQuestions')
    .where('testId', '==', testId)
    .get();

  if (tqSnap.empty) return [];

  const docs = tqSnap.docs.map(doc => doc.data());
  docs.sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));

  const questionIds = docs.map(d => d.questionId);
  if (questionIds.length === 0) return [];

  // Fetch actual question contents from the reusable questions bank
  const qbSnap = await db.collection('questions')
    .where('questionId', 'in', questionIds)
    .get();

  const questionsMap = {};
  qbSnap.docs.forEach(doc => {
    questionsMap[doc.id] = doc.data();
  });

  return docs.map(d => {
    const qId = d.questionId;
    return {
      ...questionsMap[qId],
      testQuestionId: d.testQuestionId,
      order: d.order
    };
  }).filter(q => q.questionId);
};

/**
 * Evaluate test answers server-side to calculate scores, supporting negative marking.
 */
const evaluateTest = (questions, studentAnswers) => {
  let score = 0;
  let totalMarks = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;

  questions.forEach(q => {
    const qId = q.questionId;
    const studentAnswer = studentAnswers[qId];
    const correctAnswer = q.correctAnswer;
    const questionMarks = Number(q.marks) || 10;
    
    totalMarks += questionMarks;

    // Check if skipped
    if (studentAnswer === undefined || studentAnswer === null || studentAnswer === '' || (Array.isArray(studentAnswer) && studentAnswer.length === 0)) {
      skippedCount++;
      return;
    }

    let isCorrect = false;

    // Evaluate based on type
    if (q.type === 'multiple') {
      // Multi-Select
      if (Array.isArray(studentAnswer) && Array.isArray(correctAnswer)) {
        const sortedStudent = [...studentAnswer].sort();
        const sortedCorrect = [...correctAnswer].sort();
        isCorrect = sortedStudent.length === sortedCorrect.length && 
                    sortedStudent.every((val, index) => val === sortedCorrect[index]);
      }
    } else if (q.type === 'numerical' || q.type === 'fill_in_blank') {
      // Text/Number matching
      isCorrect = String(studentAnswer).trim().toLowerCase() === String(correctAnswer).trim().toLowerCase();
    } else {
      // Single Choice (MCQ) or True/False
      isCorrect = String(studentAnswer).trim() === String(correctAnswer).trim();
    }

    if (isCorrect) {
      score += questionMarks;
      correctCount++;
    } else {
      wrongCount++;
      // Apply negative marking if configured on the question
      const negativeMarks = Number(q.negativeMarks) || 0;
      score -= negativeMarks;
    }
  });

  const percentage = totalMarks > 0 ? Number(((score / totalMarks) * 100).toFixed(2)) : 0;

  return {
    score,
    totalMarks,
    percentage,
    correctCount,
    wrongCount,
    skippedCount
  };
};

module.exports = {
  getTest,
  getTestQuestions,
  evaluateTest
};
