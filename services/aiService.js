const { GoogleGenerativeAI } = require('@google/generative-ai');
const { db, admin } = require('../config/firebase');

// Ensure you have GEMINI_API_KEY in your env
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ 
  model: 'gemini-1.5-flash',
  generationConfig: { temperature: 0.7, maxOutputTokens: 4096 }
});

// Simple in-memory rate limiter (max 20 req/min per user)
const rateLimits = new Map();

function checkRateLimit(userId) {
  if (!userId) return true; // Skip if no user ID provided
  const now = Date.now();
  const windowMs = 60 * 1000;
  const maxReq = 20;

  if (!rateLimits.has(userId)) {
    rateLimits.set(userId, { count: 1, resetTime: now + windowMs });
    return true;
  }

  const userLimit = rateLimits.get(userId);
  if (now > userLimit.resetTime) {
    userLimit.count = 1;
    userLimit.resetTime = now + windowMs;
    return true;
  }

  if (userLimit.count >= maxReq) {
    throw new Error('Rate limit exceeded. Please wait a minute before making more AI requests.');
  }

  userLimit.count += 1;
  return true;
}

const safeGenerate = async (systemPrompt, userPrompt, userId = null, retries = 2) => {
  try {
    if (userId) checkRateLimit(userId);
    const chat = model.startChat({
      history: [
        { role: 'user', parts: [{ text: systemPrompt }] },
        { role: 'model', parts: [{ text: 'Understood. I will follow these instructions.' }] }
      ]
    });

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('AI Request Timed Out')), 15000)
    );

    const result = await Promise.race([
      chat.sendMessage(userPrompt),
      timeoutPromise
    ]);

    return result.response.text();
  } catch (error) {
    console.error('AI Generation Error:', error);
    
    // Auto-retry on specific errors like network or timeouts
    if (retries > 0 && (error.message.includes('Timeout') || error.message.includes('fetch'))) {
      console.log(`Retrying AI request... (${retries} attempts left)`);
      return safeGenerate(systemPrompt, userPrompt, userId, retries - 1);
    }

    if (error.message.includes('Quota exceeded') || error.status === 429) {
      return "The AI service is currently busy or over quota. Please try again later.";
    }

    // Fallback response for UI gracefully
    return "I am currently unable to process your request due to a technical error. Please try again in a few moments.";
  }
};

exports.chat = async (message, history = [], userId = null) => {
  try {
    if (userId) checkRateLimit(userId);
    const formattedHistory = history.map(msg => ({
      role: msg.role === 'ai' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    }));
    
    // Add system instruction for NCERT focused chat
    if (formattedHistory.length === 0 || formattedHistory[0].role !== 'user' || !formattedHistory[0].parts[0].text.includes('NCERT')) {
      formattedHistory.unshift({
        role: 'user',
        parts: [{ text: 'You are an expert NCERT tutor for Indian students. Answer academic queries clearly, strictly following CBSE/NCERT syllabus.' }]
      });
      formattedHistory.unshift({
        role: 'model',
        parts: [{ text: 'I am ready to help you with your NCERT studies.' }]
      });
    }

    const chat = model.startChat({ history: formattedHistory });
    const result = await chat.sendMessage(message);
    return result.response.text();
  } catch (error) {
    console.error('AI Chat Error:', error);
    throw new Error(`AI Chat Error: ${error.message}`);
  }
};

exports.generateLessonPlan = async ({ subject, class: grade, chapter, duration, userId }) => {
  const systemPrompt = 'You are an expert teacher. Create a detailed, engaging lesson plan following the NCERT syllabus for Indian schools.';
  const userPrompt = `Create a lesson plan for Class ${grade} ${subject}, Chapter: "${chapter}". Duration: ${duration || '45 minutes'}. Include: Learning Objectives, Introduction, Main Activities, Assessment, and Conclusion. Format in Markdown.`;
  return safeGenerate(systemPrompt, userPrompt, userId);
};

exports.generateNotes = async ({ subject, class: grade, chapter, topic, userId }) => {
  const systemPrompt = 'You are an expert NCERT content creator. Create concise, highly accurate study notes suitable for CBSE board exams.';
  const userPrompt = `Create detailed study notes for Class ${grade} ${subject}, Chapter: "${chapter}"${topic ? `, Topic: "${topic}"` : ''}. Include key definitions, formulas (if any), important points, and examples. Format clearly in Markdown with headings and bullet points.`;
  return safeGenerate(systemPrompt, userPrompt, userId);
};

exports.generateMCQs = async ({ subject, class: grade, chapter, count = 10, difficulty = 'Medium', userId }) => {
  const systemPrompt = 'You are an expert test creator following the CBSE/NCERT pattern.';
  const userPrompt = `Generate ${count} multiple-choice questions for Class ${grade} ${subject}, Chapter: "${chapter}". Difficulty: ${difficulty}. 
  Provide the output strictly in Markdown format with questions numbered, followed by 4 options (A, B, C, D), and clearly mark the correct answer with a brief explanation.`;
  return safeGenerate(systemPrompt, userPrompt, userId);
};

exports.generateQuestionPaper = async ({ subject, class: grade, chapters, marks = 50, duration = '2 Hours', userId }) => {
  const systemPrompt = 'You are an expert examiner creating CBSE/NCERT compliant question papers.';
  const userPrompt = `Create a question paper for Class ${grade} ${subject}. Total Marks: ${marks}, Duration: ${duration}.
  Covering Chapters: ${chapters}. Include a mix of Very Short Answer (VSA), Short Answer (SA), and Long Answer (LA) questions with appropriate marks distribution. Provide a marking scheme at the end. Format in Markdown.`;
  return safeGenerate(systemPrompt, userPrompt, userId);
};

exports.generateAssignment = async ({ subject, class: grade, chapter, userId }) => {
  const systemPrompt = 'You are a school teacher creating homework assignments based on the NCERT syllabus.';
  const userPrompt = `Create a homework assignment for Class ${grade} ${subject}, Chapter: "${chapter}". 
  Include theoretical questions, numericals/applications (if applicable), and one creative/HOTS (Higher Order Thinking Skills) question. Format in Markdown.`;
  return safeGenerate(systemPrompt, userPrompt, userId);
};

exports.generateFlashcards = async ({ subject, class: grade, chapter, count = 15, userId }) => {
  const systemPrompt = 'You are an AI generating study flashcards for quick revision based on the NCERT curriculum.';
  const userPrompt = `Create ${count} flashcards for Class ${grade} ${subject}, Chapter: "${chapter}". 
  Format as:
  **Q:** [Question/Term]
  **A:** [Answer/Definition]
  Make them concise and easy to memorize.`;
  return safeGenerate(systemPrompt, userPrompt, userId);
};

exports.generateRevisionNotes = async ({ subject, class: grade, chapter, userId }) => {
  const systemPrompt = 'You are an expert educator creating last-minute revision notes for CBSE students.';
  const userPrompt = `Create quick revision notes (cheat sheet style) for Class ${grade} ${subject}, Chapter: "${chapter}". 
  Focus on the most important concepts, formulas, dates, or keywords. Make it highly scannable using bold text and bullet points. Format in Markdown.`;
  return safeGenerate(systemPrompt, userPrompt, userId);
};

exports.generateMindMap = async ({ subject, class: grade, chapter, userId }) => {
  const systemPrompt = 'You are an educational assistant creating text-based mind maps for NCERT chapters.';
  const userPrompt = `Create a detailed text-based mind map (tree structure) for Class ${grade} ${subject}, Chapter: "${chapter}". 
  Use markdown lists and indentation to show hierarchical relationships between main topics, subtopics, and key details.`;
  return safeGenerate(systemPrompt, userPrompt, userId);
};

exports.generateStudyPlanner = async ({ subject, class: grade, chapters, days = 7, userId }) => {
  const systemPrompt = 'You are a student counselor creating effective study schedules.';
  const userPrompt = `Create a ${days}-day study planner for a Class ${grade} student to cover ${subject} chapters: ${chapters}. 
  Break down the topics logically day by day, including time for revision and practice. Format as a Markdown table or list.`;
  return safeGenerate(systemPrompt, userPrompt, userId);
};

exports.generateChapterSummary = async ({ subject, class: grade, chapter, userId }) => {
  const systemPrompt = 'You are a teacher summarizing NCERT chapters.';
  const userPrompt = `Write a comprehensive yet concise summary of Class ${grade} ${subject}, Chapter: "${chapter}". 
  Capture the essence of the chapter in 3-4 paragraphs, highlighting the main takeaways.`;
  return safeGenerate(systemPrompt, userPrompt, userId);
};

exports.explainConcept = async ({ concept, class: grade, subject, userId }) => {
  const systemPrompt = 'You are an expert tutor known for explaining complex concepts simply to students.';
  const userPrompt = `Explain the concept of "${concept}" to a Class ${grade} student studying ${subject} (NCERT syllabus). 
  Use simple language, analogies, and step-by-step breakdown. Avoid jargon where possible. Format in Markdown.`;
  return safeGenerate(systemPrompt, userPrompt, userId);
};

exports.evaluateAnswer = async ({ question, studentAnswer, correctAnswer, maxMarks, userId }) => {
  const systemPrompt = 'You are an objective and constructive examiner evaluating student answers.';
  const userPrompt = `Question: ${question}
  Max Marks: ${maxMarks}
  Correct Answer / Key Points: ${correctAnswer}
  
  Student's Answer: ${studentAnswer}
  
  Evaluate the student's answer. Provide:
  1. Marks Awarded (out of ${maxMarks})
  2. Feedback (what is good, what is missing, any misconceptions)
  3. Suggested Improvement. Format in Markdown.`;
  return safeGenerate(systemPrompt, userPrompt, userId);
};

exports.generateHOTS = async ({ subject, class: grade, chapter, userId }) => {
  const systemPrompt = 'You are an expert academic content creator specializing in Higher Order Thinking Skills (HOTS) questions for CBSE.';
  const userPrompt = `Generate 5 Higher Order Thinking Skills (HOTS) questions with detailed answers for Class ${grade} ${subject}, Chapter: "${chapter}". 
  These questions should test application, analysis, and synthesis rather than direct recall. Format in Markdown.`;
  return safeGenerate(systemPrompt, userPrompt, userId);
};

exports.getRecommendations = async ({ weakTopics, recentResults, class: grade, userId }) => {
  const systemPrompt = 'You are a personalized academic advisor for students.';
  const userPrompt = `A Class ${grade} student has weak topics: ${weakTopics.join(', ')}. 
  Their recent test results show: ${recentResults}. 
  Provide 3-5 specific, actionable study recommendations and strategies to improve their performance in these areas.`;
  return safeGenerate(systemPrompt, userPrompt, userId);
};

exports.detectWeakTopics = async (testResults, userId) => {
  const systemPrompt = 'You are an educational data analyst.';
  const userPrompt = `Analyze these test results: ${JSON.stringify(testResults)}. 
  Identify the top 3 weak topics or areas where the student is struggling. Return only the topic names as a comma-separated list.`;
  return safeGenerate(systemPrompt, userPrompt, userId);
};

exports.streamChat = async (message, history = [], userId) => {
  try {
    if (userId) checkRateLimit(userId);
    const formattedHistory = history.map(msg => ({
      role: msg.role === 'ai' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    }));
    const chat = model.startChat({ history: formattedHistory });
    const result = await chat.sendMessageStream(message);
    return result.stream;
  } catch (error) {
    console.error('AI Stream Error:', error);
    throw new Error(`AI Stream Error: ${error.message}`);
  }
};

exports.logUsage = async (userId, tool, tokensUsed) => {
  try {
    await db.collection('ai_usage').add({
      userId,
      tool,
      tokensUsed,
      timestamp: admin.firestore.FieldValue.serverTimestamp()
    });
  } catch (error) {
    console.error('Failed to log AI usage:', error);
  }
};
