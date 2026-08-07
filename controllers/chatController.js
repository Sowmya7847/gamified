/**
 * Chat Controller
 * Manages rendering the student tutor interface and processing AJAX conversations.
 */

const chatService = require('../services/chatService');
const markdownService = require('../services/markdownService');

// Render the interactive tutoring chatbot page
exports.getChatPage = async (req, res) => {
  const studentId = req.userDoc.uid;
  try {
    const rawMessages = await chatService.getChatHistory(studentId);
    
    // Map text to HTML format
    const messages = rawMessages.map(m => ({
      sender: m.sender,
      htmlText: markdownService.renderHtml(m.text),
      timestamp: m.timestamp
    }));

    res.render('student/ai-chat', {
      title: 'Ask AI Tutor - EcoPlatform',
      userDoc: req.userDoc,
      messages,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error loading AI chat page:', error);
    res.redirect('/student/dashboard?error=Failed+to+load+AI+chat.');
  }
};

// Handle message submission from student (AJAX)
exports.postMessage = async (req, res) => {
  const studentId = req.userDoc.uid;
  const { prompt } = req.body;

  if (!prompt || prompt.trim() === '') {
    return res.status(400).json({ success: false, error: 'Prompt is required.' });
  }

  try {
    const responseMessage = await chatService.sendMessage(studentId, prompt.trim());
    const htmlResponse = markdownService.renderHtml(responseMessage.text);

    res.json({
      success: true,
      sender: 'ai',
      htmlText: htmlResponse
    });
  } catch (error) {
    console.error('AJAX AI message error:', error);
    res.status(500).json({
      success: false,
      error: 'Tutor Assistant is offline. Please try again.'
    });
  }
};

// Clear Chat Log (AJAX)
exports.postClearChat = async (req, res) => {
  const studentId = req.userDoc.uid;
  try {
    await chatService.clearChat(studentId);
    res.json({ success: true });
  } catch (error) {
    console.error('Clear chat error:', error);
    res.status(500).json({ success: false, error: 'Failed to clear chat log.' });
  }
};
