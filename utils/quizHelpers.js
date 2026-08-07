/**
 * Quiz Helpers - Compatibility Shim
 * This file forwards all exports to testHelpers.js (renamed during LMS migration).
 * Keeps backward compatibility for any controllers that still reference quizHelpers.
 */

const { getTest, getTestQuestions, evaluateTest } = require('./testHelpers');

// Map quiz terminology to test terminology
const getQuiz = getTest;
const getQuizQuestions = getTestQuestions;
const evaluateQuiz = evaluateTest;

module.exports = {
  getQuiz,
  getQuizQuestions,
  evaluateQuiz,
  // Also export test names directly
  getTest,
  getTestQuestions,
  evaluateTest
};
