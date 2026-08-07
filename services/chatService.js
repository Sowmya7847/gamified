/**
 * Chat Service
 * Manages user conversational records in the aiChats collection.
 */

const { db } = require('../config/firebase');
const aiService = require('./aiService');

/**
 * Send a message to the AI Assistant and log the dialog.
 * @param {string} userId - Student UID.
 * @param {string} text - User prompt text.
 */
const sendMessage = async (userId, text) => {
  if (!userId || !text) throw new Error('User ID and prompt text are required.');

  const chatRef = db.collection('aiChats').doc(userId);
  const chatDoc = await chatRef.get();

  let messages = [];
  if (chatDoc.exists) {
    messages = chatDoc.data().messages || [];
  }

  // Limit conversation history in prompt size to last 6 messages
  const recentHistory = messages.slice(-6);
  const promptContext = recentHistory.map(m => `${m.sender}: ${m.text}`).join('\n') + `\nuser: ${text}\nai:`;

  // Append user message
  const userMsg = { sender: 'user', text, timestamp: new Date() };
  messages.push(userMsg);

  // Call AI response
  console.log('Sending prompt context to AI Service...');
  const aiResponseText = await aiService.generateResponse(promptContext, 'You are an environmental science tutoring assistant. Return clear answers using Markdown formatting, lists, and code blocks where applicable.');

  const aiMsg = { sender: 'ai', text: aiResponseText, timestamp: new Date() };
  messages.push(aiMsg);

  // Write changes back
  await chatRef.set({
    userId,
    messages,
    updatedAt: new Date()
  }, { merge: true });

  return aiMsg;
};

/**
 * Fetch historical messages array for a student.
 */
const getChatHistory = async (userId) => {
  const chatDoc = await db.collection('aiChats').doc(userId).get();
  if (chatDoc.exists) {
    return chatDoc.data().messages || [];
  }
  return [];
};

/**
 * Clear conversational history.
 */
const clearChat = async (userId) => {
  await db.collection('aiChats').doc(userId).delete();
  return { success: true };
};

module.exports = {
  sendMessage,
  getChatHistory,
  clearChat
};
