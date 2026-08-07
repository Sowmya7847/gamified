const { db } = require('../config/firebase');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

exports.detectWeakTopics = async (userId) => {
    try {
        const snapshot = await db.collection('testResults')
            .where('userId', '==', userId)
            .get();
            
        if (snapshot.empty) return [];
        
        const results = [];
        snapshot.forEach(doc => results.push(doc.data()));
        
        // Calculate average score per topic
        const topicScores = {};
        
        for (const result of results) {
            const topic = result.topic || 'General';
            if (!topicScores[topic]) {
                topicScores[topic] = { totalScore: 0, count: 0 };
            }
            // Assuming result has percentage or score/total
            const percentage = result.percentage || (result.score / result.totalQuestions) * 100 || 0;
            topicScores[topic].totalScore += percentage;
            topicScores[topic].count += 1;
        }
        
        const weakTopics = [];
        for (const [topic, data] of Object.entries(topicScores)) {
            const average = data.totalScore / data.count;
            if (average < 70) { // Consider topics below 70% as weak
                weakTopics.push({ topic, average });
            }
        }
        
        // Sort by lowest average first
        weakTopics.sort((a, b) => a.average - b.average);
        
        return weakTopics.map(w => w.topic);
    } catch (error) {
        console.error('Error detecting weak topics:', error);
        return [];
    }
};

exports.generateStudyPlan = async (userId, userDoc) => {
    try {
        const weakTopics = await this.detectWeakTopics(userId);
        
        let prompt = `You are an expert AI academic counselor for an NCERT-based curriculum.
Generate a comprehensive, actionable 7-day study plan for a student named ${userDoc.name || 'Student'}.
Current academic level/class: ${userDoc.class || 'High School'}.
`;

        if (weakTopics.length > 0) {
            prompt += `\nThe student needs to focus on improving the following weak topics: ${weakTopics.join(', ')}.\n`;
        } else {
            prompt += `\nThe student is doing well generally, provide a balanced revision plan.\n`;
        }
        
        prompt += `\nOutput the study plan in clear Markdown format, organized by day (Day 1, Day 2, etc.). Include specific actionable tasks and study techniques. Keep it encouraging and structured.`;

        const result = await model.generateContent(prompt);
        const planText = result.response.text();
        
        const planData = {
            userId,
            content: planText,
            createdAt: new Date(),
            weakTopics,
            status: 'active'
        };
        
        await this.saveStudyPlan(userId, planData);
        
        return planData;
    } catch (error) {
        console.error('Error generating study plan:', error);
        throw error;
    }
};

exports.saveStudyPlan = async (userId, planData) => {
    try {
        // Save the latest plan as the active one, mark older ones as completed/archived
        const existingPlansSnapshot = await db.collection('studyPlans')
            .where('userId', '==', userId)
            .get();
            
        const batch = db.batch();
        existingPlansSnapshot.forEach(doc => {
            if (doc.data().status === 'active') {
                batch.update(doc.ref, { status: 'archived', updatedAt: new Date() });
            }
        });
        
        const newPlanRef = db.collection('studyPlans').doc();
        batch.set(newPlanRef, planData);
        
        await batch.commit();
        
        return newPlanRef.id;
    } catch (error) {
        console.error('Error saving study plan:', error);
        throw error;
    }
};

exports.getStudyPlan = async (userId) => {
    try {
        const snapshot = await db.collection('studyPlans')
            .where('userId', '==', userId)
            .get();
            
        let activePlan = null;
        snapshot.forEach(doc => {
            const data = doc.data();
            if (data.status === 'active') {
                activePlan = { id: doc.id, ...data };
            }
        });
        
        // If there's no explicitly active plan but there are plans, get the most recent one
        if (!activePlan && !snapshot.empty) {
            const plans = [];
            snapshot.forEach(doc => plans.push({ id: doc.id, ...doc.data() }));
            plans.sort((a, b) => b.createdAt.toDate() - a.createdAt.toDate());
            activePlan = plans[0];
        }
        
        return activePlan;
    } catch (error) {
        console.error('Error getting study plan:', error);
        throw error;
    }
};

exports.getPersonalRecommendations = async (userId, userDoc) => {
    try {
        const weakTopics = await this.detectWeakTopics(userId);
        
        const prompt = `You are a personalized learning assistant for the NCERT curriculum.
Based on the student profile:
- Name: ${userDoc.name || 'Student'}
- Class: ${userDoc.class || 'N/A'}
- Weak Areas: ${weakTopics.length > 0 ? weakTopics.join(', ') : 'None identified currently'}

Provide 3-5 specific, highly actionable recommendations for learning resources (like types of videos to watch, practice test strategies, or textbook chapters to read) to help this student improve. 
Format as a bulleted list in Markdown.`;

        const result = await model.generateContent(prompt);
        return result.response.text();
    } catch (error) {
        console.error('Error getting personal recommendations:', error);
        throw error;
    }
};
