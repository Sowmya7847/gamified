/**
 * Learning Path Service - Google Gemini Only
 * Generates dynamic curriculum roadmaps using Gemini.
 */

const { db } = require('../config/firebase');
const aiService = require('./aiService');

/**
 * Get or generate student learning path.
 */
const getLearningPath = async (userId) => {
  if (!userId) throw new Error('Student UID is required.');

  const pathRef = db.collection('learningPaths').doc(userId);
  const pathDoc = await pathRef.get();

  if (pathDoc.exists) {
    return pathDoc.data();
  }

  // Generate a customized path via Gemini
  const prompt = `Design a 3-stage environmental science learning roadmap for a student.
Each stage must have:
1. "title": Name of stage (e.g., 'Introduction to Ecology')
2. "objective": Learning goal
3. "tasks": List of 2 practice tasks

Return a valid JSON object ONLY.
Template:
{
  "stages": [
    { "title": "Stage 1", "objective": "Goal 1", "tasks": ["Task A", "Task B"] }
  ]
}`;

  const systemInstruction = 'You are an environmental curriculum designer. Output structured JSON objects only.';

  console.log(`Routing study roadmap query to Gemini for student ${userId}...`);
  const pathData = await aiService.generateJsonResponse(prompt, systemInstruction);

  const result = {
    userId,
    stages: pathData.stages || [],
    createdAt: new Date()
  };

  await pathRef.set(result);
  return result;
};

module.exports = {
  getLearningPath
};
