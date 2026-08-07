const { db } = require('../config/firebase');

function generateJoinCode() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

exports.teacherDashboard = async (req, res) => {
    res.render('teacher/live-quiz/dashboard', {
        title: 'Live Quiz Dashboard',
        userDoc: req.userDoc
    });
};

exports.createQuiz = async (req, res) => {
    try {
        const { title, questions } = req.body;
        // questions is an array of { text, options: [string], correctOptionIndex: number }

        let parsedQuestions = [];
        try {
            parsedQuestions = typeof questions === 'string' ? JSON.parse(questions) : questions;
        } catch(e) {
            return res.status(400).send("Invalid questions format");
        }

        const joinCode = generateJoinCode();
        
        const quizRef = db.collection('liveQuizzes').doc();
        await quizRef.set({
            title,
            teacherId: req.user.uid,
            joinCode,
            status: 'waiting', // waiting, live, ended
            currentQuestionIndex: -1,
            revealResults: false,
            createdAt: new Date().toISOString()
        });

        // Add questions
        for (let i = 0; i < parsedQuestions.length; i++) {
            await quizRef.collection('questions').doc(i.toString()).set(parsedQuestions[i]);
        }

        res.redirect(`/teacher/live-quiz/${quizRef.id}/host`);
    } catch (error) {
        console.error(error);
        res.status(500).send('Error creating quiz');
    }
};

exports.hostQuiz = async (req, res) => {
    try {
        const quizId = req.params.quizId;
        const quizDoc = await db.collection('liveQuizzes').doc(quizId).get();
        
        if (!quizDoc.exists) return res.status(404).send('Quiz not found');
        const quiz = quizDoc.data();
        
        if (quiz.teacherId !== req.user.uid) return res.status(403).send('Unauthorized');

        const questionsSnapshot = await db.collection('liveQuizzes').doc(quizId).collection('questions').get();
        const totalQuestions = questionsSnapshot.size;

        res.render('teacher/live-quiz/host', {
            title: 'Host Quiz: ' + quiz.title,
            userDoc: req.userDoc,
            quizId,
            quiz,
            totalQuestions
        });
    } catch (error) {
        console.error(error);
        res.status(500).send('Error loading host page');
    }
};

exports.nextQuestion = async (req, res) => {
    try {
        const quizId = req.params.quizId;
        const quizRef = db.collection('liveQuizzes').doc(quizId);
        
        const doc = await quizRef.get();
        if (!doc.exists) return res.status(404).send('Not found');
        if (doc.data().teacherId !== req.user.uid) return res.status(403).send('Unauthorized');

        const newIndex = doc.data().currentQuestionIndex + 1;
        
        await quizRef.update({
            status: 'live',
            currentQuestionIndex: newIndex,
            revealResults: false
        });

        const io = req.app.get('io');
        io.to(doc.data().joinCode).emit('new-question', newIndex);

        res.json({ success: true, currentIndex: newIndex });
    } catch (error) {
        res.status(500).json({ error: 'Error going to next question' });
    }
};

exports.revealResults = async (req, res) => {
    try {
        const quizId = req.params.quizId;
        const quizRef = db.collection('liveQuizzes').doc(quizId);
        
        const doc = await quizRef.get();
        if (!doc.exists) return res.status(404).send('Not found');
        if (doc.data().teacherId !== req.user.uid) return res.status(403).send('Unauthorized');

        await quizRef.update({
            revealResults: true
        });

        // calculate stats and get correct answer
        const index = doc.data().currentQuestionIndex;
        const qDoc = await quizRef.collection('questions').doc(index.toString()).get();
        const correctOptionIndex = qDoc.exists ? qDoc.data().correctOptionIndex : -1;

        const io = req.app.get('io');
        io.to(doc.data().joinCode).emit('reveal-results', { correctOptionIndex });

        const responsesSnapshot = await quizRef.collection('responses').where('questionIndex', '==', index).get();
        
        let counts = {};
        responsesSnapshot.forEach(r => {
            const ans = r.data().selectedOption;
            counts[ans] = (counts[ans] || 0) + 1;
        });

        res.json({ success: true, counts });
    } catch (error) {
        res.status(500).json({ error: 'Error revealing results' });
    }
};

exports.endQuiz = async (req, res) => {
    try {
        const quizId = req.params.quizId;
        const quizRef = db.collection('liveQuizzes').doc(quizId);
        
        const doc = await quizRef.get();
        if (!doc.exists) return res.status(404).send('Not found');
        if (doc.data().teacherId !== req.user.uid) return res.status(403).send('Unauthorized');

        await quizRef.update({
            status: 'ended'
        });

        const io = req.app.get('io');
        io.to(doc.data().joinCode).emit('quiz-ended');

        // Get final leaderboard
        const responsesSnapshot = await quizRef.collection('responses').get();
        const scores = {};
        const questionsCache = {};
        
        const questionsSnapshot = await quizRef.collection('questions').get();
        questionsSnapshot.forEach(q => {
            questionsCache[q.id] = q.data().correctOptionIndex;
        });

        responsesSnapshot.forEach(r => {
            const data = r.data();
            const correctAns = questionsCache[data.questionIndex.toString()];
            if (!scores[data.userName]) scores[data.userName] = 0;
            if (data.selectedOption === correctAns) {
                scores[data.userName] += 100; // 100 points per correct answer
            }
        });

        const leaderboard = Object.keys(scores).map(name => ({ name, score: scores[name] })).sort((a,b) => b.score - a.score);

        res.json({ success: true, leaderboard });
    } catch (error) {
        res.status(500).json({ error: 'Error ending quiz' });
    }
};

exports.joinPage = (req, res) => {
    res.render('student/live-quiz/join', {
        title: 'Join Live Quiz',
        userDoc: req.userDoc
    });
};

exports.joinQuiz = async (req, res) => {
    try {
        const { joinCode, displayName, avatar } = req.body;
        const quizzes = await db.collection('liveQuizzes').where('joinCode', '==', joinCode).limit(1).get();
        
        if (quizzes.empty) {
            return res.status(404).send('Invalid join code');
        }

        const quizDoc = quizzes.docs[0];
        if (quizDoc.data().status === 'ended') {
             return res.status(400).send('Quiz has ended');
        }

        // Store custom display name and avatar in session for this quiz
        if (!req.session.liveQuiz) req.session.liveQuiz = {};
        req.session.liveQuiz[quizDoc.id] = { displayName, avatar };

        const io = req.app.get('io');
        // Let teacher know someone joined
        io.to(joinCode).emit('participant-joined', { name: displayName, avatar });

        res.redirect(`/student/live-quiz/${quizDoc.id}/play`);
    } catch (error) {
        res.status(500).send('Error joining quiz');
    }
};

exports.playQuiz = async (req, res) => {
    try {
        const quizId = req.params.quizId;
        const quizDoc = await db.collection('liveQuizzes').doc(quizId).get();
        
        if (!quizDoc.exists) return res.status(404).send('Not found');

        // get current question
        const quiz = quizDoc.data();
        let questionData = null;
        if (quiz.currentQuestionIndex >= 0) {
            const qDoc = await db.collection('liveQuizzes').doc(quizId).collection('questions').doc(quiz.currentQuestionIndex.toString()).get();
            if (qDoc.exists) {
                questionData = qDoc.data();
                // delete correctAnswer before sending to client!
                delete questionData.correctOptionIndex; 
            }
        }

        const quizSession = req.session.liveQuiz && req.session.liveQuiz[quizId] ? req.session.liveQuiz[quizId] : { displayName: req.userDoc.name, avatar: '👤' };

        res.render('student/live-quiz/play', {
            title: 'Live Quiz: ' + quiz.title,
            userDoc: req.userDoc,
            quizId,
            quiz,
            questionData,
            studentInfo: quizSession
        });
    } catch (error) {
        console.error(error);
        res.status(500).send('Error loading play page');
    }
};

exports.submitAnswer = async (req, res) => {
    try {
        const quizId = req.params.quizId;
        const { questionIndex, selectedOption } = req.body;

        const quizRef = db.collection('liveQuizzes').doc(quizId);
        
        const quizSession = req.session.liveQuiz && req.session.liveQuiz[quizId] ? req.session.liveQuiz[quizId] : { displayName: req.userDoc.name, avatar: '👤' };

        await quizRef.collection('responses').doc(`${req.user.uid}_${questionIndex}`).set({
            userId: req.user.uid,
            userName: quizSession.displayName,
            avatar: quizSession.avatar,
            questionIndex: parseInt(questionIndex),
            selectedOption: parseInt(selectedOption),
            timestamp: new Date().toISOString()
        });

        const quizDoc = await quizRef.get();
        const io = req.app.get('io');
        io.to(quizDoc.data().joinCode).emit('student-answered');

        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Error submitting answer' });
    }
};
