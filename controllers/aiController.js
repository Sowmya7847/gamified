const aiService = require('../services/aiService');
const admin = require('firebase-admin');

// ---------------- STUDENT ROUTES ----------------

exports.getChatPage = async (req, res) => {
  try {
    res.render('student/ai-chat', {
      userDoc: req.userDoc,
      title: 'AI Tutor Chat'
    });
  } catch (error) {
    console.error('Error rendering AI chat page:', error);
    res.status(500).send('Server Error');
  }
};

exports.postChat = async (req, res) => {
  try {
    const { message, class: studentClass, history } = req.body;
    const userId = req.userDoc ? req.userDoc.uid : null;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const responseText = await aiService.chat(message, history || [], userId);

    // Optionally log usage
    if (userId) {
      aiService.logUsage(userId, 'chat', responseText.length); // Rough estimation
    }

    res.json({ response: responseText });
  } catch (error) {
    console.error('AI Chat POST Error:', error);
    res.status(500).json({ error: error.message || 'Error generating AI response' });
  }
};

exports.quickChat = async (req, res) => {
  try {
    const { prompt } = req.body;
    const userId = req.userDoc ? req.userDoc.uid : null;
    
    if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

    const responseText = await aiService.chat(prompt, [], userId);
    res.json({ response: responseText });
  } catch (error) {
    res.status(500).json({ error: 'AI quick chat failed' });
  }
};


// ---------------- TEACHER ROUTES ----------------

exports.getAIToolsPage = async (req, res) => {
  try {
    res.render('teacher/lesson-generator', {
      userDoc: req.userDoc,
      title: 'AI Teaching Tools',
      subjects: ['Physics', 'Chemistry', 'Maths', 'Biology', 'English', 'History', 'Geography'],
      classes: [6, 7, 8, 9, 10, 11, 12]
    });
  } catch (error) {
    console.error('Error rendering AI Tools page:', error);
    res.status(500).send('Server Error');
  }
};

exports.generateContent = async (req, res) => {
  try {
    const { tool, subject, class: grade, chapter, topic, count, difficulty, duration } = req.body;
    const userId = req.userDoc ? req.userDoc.uid : null;

    if (!tool || !subject || !grade || !chapter) {
      return res.status(400).json({ error: 'Tool, subject, class, and chapter are required.' });
    }

    let generatedContent = '';
    const params = { subject, class: grade, chapter, topic, count, difficulty, duration, userId };

    switch (tool) {
      case 'Lesson Plan':
        generatedContent = await aiService.generateLessonPlan(params);
        break;
      case 'Study Notes':
        generatedContent = await aiService.generateNotes(params);
        break;
      case 'MCQ Questions':
        generatedContent = await aiService.generateMCQs(params);
        break;
      case 'Question Paper':
        // Modify chapters to be an array or string based on input
        params.chapters = chapter; 
        generatedContent = await aiService.generateQuestionPaper(params);
        break;
      case 'Assignment':
        generatedContent = await aiService.generateAssignment(params);
        break;
      case 'Flashcards':
        generatedContent = await aiService.generateFlashcards(params);
        break;
      case 'Revision Notes':
        generatedContent = await aiService.generateRevisionNotes(params);
        break;
      case 'Mind Map':
        generatedContent = await aiService.generateMindMap(params);
        break;
      case 'Study Planner':
        params.chapters = chapter;
        generatedContent = await aiService.generateStudyPlanner(params);
        break;
      case 'Chapter Summary':
        generatedContent = await aiService.generateChapterSummary(params);
        break;
      case 'HOTS Questions':
        generatedContent = await aiService.generateHOTS(params);
        break;
      default:
        return res.status(400).json({ error: 'Invalid tool selected.' });
    }

    if (userId) {
      aiService.logUsage(userId, tool, generatedContent.length);
    }

    res.json({ content: generatedContent, markdown: true });
  } catch (error) {
    console.error('AI Generate Content Error:', error);
    res.status(500).json({ error: error.message || 'Error generating content' });
  }
};

exports.generateTest = async (req, res) => {
  try {
    const params = req.body;
    params.userId = req.userDoc ? req.userDoc.uid : null;
    const paper = await aiService.generateQuestionPaper(params);
    res.json({ content: paper });
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate test' });
  }
};


// ---------------- ADMIN ROUTES ----------------

exports.getAdminAIDashboard = async (req, res) => {
  try {
    const db = admin.firestore();
    const usageSnap = await db.collection('ai_usage')
      .orderBy('timestamp', 'desc')
      .limit(100)
      .get();
      
    const usageLogs = usageSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    res.render('admin/ai-dashboard', {
      userDoc: req.userDoc,
      title: 'AI Usage Dashboard',
      logs: usageLogs
    });
  } catch (error) {
    console.error('Error getting AI dashboard stats:', error);
    res.status(500).send('Server Error loading dashboard');
  }
};
