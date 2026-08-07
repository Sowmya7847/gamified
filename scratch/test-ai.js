/**
 * AI Tutoring & Personalization Module Integration Tests
 * Validates prompt returns, chat logging, quiz parsing, recommendations caches,
 * and multi-stage learning roadmaps.
 */

const { db } = require('../config/firebase');
const aiService = require('../services/aiService');
const chatService = require('../services/chatService');
const quizGeneratorService = require('../services/quizGeneratorService');
const lessonGeneratorService = require('../services/lessonGeneratorService');
const recommendationService = require('../services/recommendationService');
const learningPathService = require('../services/learningPathService');

async function runTests() {
  console.log('--- STARTING PLATFORM AI TUTOR INTEGRATION TESTS ---');

  const testUserId = 'test_ai_student_888';

  try {
    // 1. Clean up old test data
    console.log('Cleaning up old test documents...');
    await db.collection('users').doc(testUserId).delete();
    await db.collection('userProgress').doc(testUserId).delete();
    await db.collection('achievements').doc(testUserId).delete();
    await db.collection('aiChats').doc(testUserId).delete();
    await db.collection('aiRecommendations').doc(testUserId).delete();
    await db.collection('learningPaths').doc(testUserId).delete();
    console.log('✔ Cleanup complete.');

    // Pre-create mock student profile
    const mockStudent = {
      uid: testUserId,
      fullName: 'Alice AI Gamer',
      email: 'alice.ai@test.com',
      role: 'student',
      school: 'Green Academy',
      class: 'Class 12A',
      createdAt: new Date()
    };
    await db.collection('users').doc(testUserId).set(mockStudent);

    const mockProgress = {
      userId: testUserId,
      fullName: 'Alice AI Gamer',
      school: 'Green Academy',
      class: 'Class 12A',
      totalXp: 200,
      level: 2,
      currentStreak: 3,
      highestStreak: 3,
      lastLoginDate: new Date()
    };
    await db.collection('userProgress').doc(testUserId).set(mockProgress);

    const mockAchievements = {
      userId: testUserId,
      quizzesCount: 1,
      challengesCount: 1,
      badgesCount: 2,
      xpCount: 200
    };
    await db.collection('achievements').doc(testUserId).set(mockAchievements);
    console.log('✔ Mock student profile seeded.');

    // 2. Test Core AI Generator Response
    console.log('Testing Core AI Generator...');
    const text = await aiService.generateResponse('Hello! What is up?', 'You are a friendly tutor.');
    console.log('Core AI Response previews:\n', text.substring(0, 150));
    if (!text) {
      throw new Error('AI Service returned empty response.');
    }
    console.log('✔ Core AI Service generator passed.');

    // 3. Test AI Chat Conversational History
    console.log('Testing Student Chat Service logging...');
    const userMsgText = 'Explain water recycling benefits.';
    const reply = await chatService.sendMessage(testUserId, userMsgText);
    console.log('Chat AI tutor response bubble:\n', reply.text.substring(0, 150));

    const history = await chatService.getChatHistory(testUserId);
    console.log('Logged history message count:', history.length);
    if (history.length !== 2 || history[0].text !== userMsgText) {
      throw new Error('Chat history logging failed.');
    }
    console.log('✔ Chat logging service passed.');

    // 4. Test Quiz Generator Parser
    console.log('Testing Quiz Generator structured parsing...');
    const questions = await quizGeneratorService.generateQuizQuestions('Global Warming', 'medium', 2);
    console.log('Generated question text:', questions[0].questionText);
    console.log('Generated options count:', questions[0].options.length);

    if (questions.length === 0 || !questions[0].questionText || !questions[0].options) {
      throw new Error('Quiz questions parsing structure failed.');
    }
    console.log('✔ Quiz generator structured parsing passed.');

    // 5. Test Personal Study Recommendations
    console.log('Testing Study Recommendations Engine...');
    const recommendations = await recommendationService.getRecommendations(testUserId);
    console.log('Recommended Weak Topics:', recommendations.weakTopics);
    console.log('Recommended Study Plan:', recommendations.studyPlan);

    if (recommendations.weakTopics.length === 0 || !recommendations.studyPlan) {
      throw new Error('Study recommendations engine failed.');
    }
    console.log('✔ Study recommendations engine passed.');

    // 6. Test Learning Path roadmap compiler
    console.log('Testing Learning Path roadmap compiler...');
    const roadmap = await learningPathService.getLearningPath(testUserId);
    console.log('Roadmap Stage 1 title:', roadmap.stages[0].title);
    if (roadmap.stages.length === 0 || !roadmap.stages[0].title) {
      throw new Error('Roadmap compiler failed.');
    }
    console.log('✔ Learning path roadmap compiler passed.');

    // 7. Cleanup
    console.log('Cleaning up mock test documents...');
    await db.collection('users').doc(testUserId).delete();
    await db.collection('userProgress').doc(testUserId).delete();
    await db.collection('achievements').doc(testUserId).delete();
    await db.collection('aiChats').doc(testUserId).delete();
    await db.collection('aiRecommendations').doc(testUserId).delete();
    await db.collection('learningPaths').doc(testUserId).delete();
    console.log('✔ Cleanup complete.');

    console.log('--- ALL PLATFORM AI TUTOR TESTS PASSED SUCCESSFULLY! ---');
  } catch (error) {
    console.error('❌ INTEGRATION TEST FAILED:', error);
    process.exit(1);
  }
}

runTests();
