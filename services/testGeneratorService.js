/**
 * Test Generator Service - Google Gemini Only
 * Co-ordinates prompt generation and structured test validations.
 */

const aiService = require('./aiService');

/**
 * Generate practice test questions via Gemini.
 * @param {string} topic - Topic.
 * @param {string} difficulty - easy | medium | hard.
 * @param {number} count - Number of questions to build.
 * @returns {Promise<Array>} List of generated questions.
 */
const generateTestQuestions = async (topic, difficulty, count) => {
  if (!topic || !difficulty || !count) {
    throw new Error('Topic, difficulty, and question count parameters are required.');
  }

  const prompt = `Generate a practice test containing exactly ${count} questions on the topic "${topic}".
Difficulty level: ${difficulty}.
The output MUST be a valid JSON array only, with no other text, comments, or explanations outside the JSON.
Each question object in the array must contain:
1. "questionText": The text of the question.
2. "options": An array of 4 options (or 2 for True/False questions).
3. "correctOptionIndex": The 0-based index of the correct option.
4. "explanation": A detailed explanation of why the correct answer is right.

JSON Output Template:
[
  {
    "questionText": "Solve or select correct statement?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctOptionIndex": 1,
    "explanation": "Explanation text"
  }
]`;

  const systemInstruction = 'You are an expert NCERT school educator. You only output valid JSON arrays containing academic test question structures. Do not wrap output in markdown blocks.';

  console.log(`Routing dynamic test request to Gemini: ${count} questions on ${topic} (${difficulty})...`);
  
  // Directly call the validation/retry pipeline in aiService
  const questions = await aiService.generateJsonResponse(prompt, systemInstruction);
  
  if (!Array.isArray(questions)) {
    throw new Error('Gemini response parsed successfully but did not return a JSON array.');
  }

  return questions;
};

module.exports = {
  generateTestQuestions
};
