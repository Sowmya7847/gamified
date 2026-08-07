/**
 * Lesson Generator Service
 * Prompts AI to generate structured lessons summaries, key concepts, and assignments.
 */

const aiService = require('./aiService');

/**
 * Generate a lesson outline via AI.
 * @param {string} topic - Lesson topic (e.g. 'Ocean Acidification').
 */
const generateLesson = async (topic) => {
  const prompt = `Generate a comprehensive lesson plan on the topic "${topic}".
Include sections:
1. Lesson Summary
2. Learning Objectives (3 bullet points)
3. Key Concepts (definitions of key terms)
4. Revision Notes (quick study pointers)
5. Classroom Assignment & Practice Questions

Use Markdown headers and list formatting.`;

  console.log(`Generating AI Lesson for topic: ${topic}...`);
  const response = await aiService.generateResponse(prompt, 'You are an environmental science curriculum designer.');
  return response;
};

module.exports = {
  generateLesson
};
