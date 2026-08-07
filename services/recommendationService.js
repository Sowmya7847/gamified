/**
 * Recommendation Service - Google Gemini Only
 * Merges student progress summaries and requests personalized study plans from Gemini.
 */

const { db } = require('../config/firebase');
const analyticsService = require('./analyticsService');
const aiService = require('./aiService');

/**
 * Generate personalized recommendations via Gemini.
 * @param {string} userId - Student UID.
 */
const getRecommendations = async (userId) => {
  if (!userId) throw new Error('Student UID is required.');

  // 1. Fetch live metrics
  const stats = await analyticsService.getStudentAnalytics(userId);

  // 2. Draft Prompt context
  const prompt = `Analyze student metrics:
- Level: ${stats.level}
- Total XP: ${stats.totalXp}
- Quiz Average: ${stats.averageQuizScore}%
- Challenges Completed: ${stats.challengesCompleted}
- Streak: ${stats.currentStreak} Days

Based on these parameters:
1. Identify 2 weak sustainability topics they should review.
2. Recommend a personalized study plan in 3 sentences.
3. Output the result in a valid JSON object ONLY.

JSON Template:
{
  "weakTopics": ["Topic 1", "Topic 2"],
  "studyPlan": "Study plan text...",
  "suggestedQuizzes": ["Ecosystems Basics"],
  "suggestedChallenges": ["Log Recycling Activity"]
}`;

  const systemInstruction = 'You are a student tutor counselor. You only output structured JSON recommendations.';

  console.log(`Routing recommendation query to Gemini for student ${userId}...`);
  
  const recommendations = await aiService.generateJsonResponse(prompt, systemInstruction);

  // Save recommendations history in Firestore
  await db.collection('aiRecommendations').doc(userId).set({
    userId,
    ...recommendations,
    updatedAt: new Date()
  });

  return recommendations;
};

module.exports = {
  getRecommendations
};
