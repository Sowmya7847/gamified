/**
 * Result Controller
 * Handles grading, Firestore transactions for submits, and score report page generation.
 */

const { db, admin } = require('../config/firebase');
const { getQuiz, getQuizQuestions, evaluateQuiz } = require('../utils/quizHelpers');

// Submit a completed quiz attempt and run grading calculations
exports.submitAttempt = async (req, res) => {
  const quizId = req.params.id;
  const studentId = req.userDoc.uid;
  const { attemptId, answers, autoSubmitted } = req.body;
  const now = new Date();

  if (!attemptId) {
    return res.redirect('/student/quiz/quiz-list?error=Missing+attempt+ID.');
  }

  try {
    const quiz = await getQuiz(quizId);
    if (!quiz) {
      return res.redirect('/student/quiz/quiz-list?error=Quiz+not+found.');
    }

    const attemptRef = db.collection('quizAttempts').doc(attemptId);
    const attemptDoc = await attemptRef.get();

    if (!attemptDoc.exists || attemptDoc.data().studentId !== studentId) {
      return res.redirect('/student/quiz/quiz-list?error=Attempt+not+found.');
    }

    const attempt = attemptDoc.data();

    // Prevent duplicate submissions
    if (attempt.status !== 'started') {
      // Find the existing result and redirect
      const existingResult = await db.collection('quizResults')
        .where('quizId', '==', quizId)
        .where('studentId', '==', studentId)
        .where('attemptNumber', '==', attempt.attemptNumber)
        .limit(1)
        .get();

      if (!existingResult.empty) {
        return res.redirect(`/student/quiz/result/${existingResult.docs[0].id}`);
      }
      return res.redirect('/student/quiz/quiz-list?error=Attempt+already+submitted.');
    }

    // 1. Fetch questions to evaluate on the server
    const questions = await getQuizQuestions(quizId);

    // 2. Perform the scoring logic on the server
    const evaluation = evaluateQuiz(questions, answers || {});
    
    // Determine pass / fail
    const passed = evaluation.score >= quiz.passingMarks;
    const timeTaken = Math.max(0, Math.floor((now.getTime() - new Date(attempt.startTime).getTime()) / 1000));

    const resultRef = db.collection('quizResults').doc();
    const resultId = resultRef.id;

    const resultData = {
      resultId,
      quizId,
      studentId,
      attemptNumber: attempt.attemptNumber,
      score: evaluation.score,
      totalMarks: evaluation.totalMarks,
      percentage: evaluation.percentage,
      passed,
      correctCount: evaluation.correctCount,
      wrongCount: evaluation.wrongCount,
      skippedCount: evaluation.skippedCount,
      timeTaken,
      submittedAt: now
    };

    // 3. Firestore Transaction: updates attempt status, writes result, increments user stats
    const userRef = db.collection('users').doc(studentId);
    const progressRef = db.collection('progress').doc(`${studentId}_${quizId}`);

    await db.runTransaction(async (transaction) => {
      // Lock attempt and update
      transaction.update(attemptRef, {
        status: autoSubmitted === 'true' ? 'auto-submitted' : 'submitted',
        answers: answers || {},
        updatedAt: now
      });

      // Insert Result
      transaction.set(resultRef, resultData);

      // Increment completed counter on student profile
      transaction.update(userRef, {
        quizzesCompleted: admin.firestore.FieldValue.increment(1)
      });

      // Upsert student progress tracker
      transaction.set(progressRef, {
        userId: studentId,
        quizId,
        completedAt: now,
        status: passed ? 'passed' : 'failed',
        score: evaluation.score,
        percentage: evaluation.percentage
      }, { merge: true });
    });

    console.log(`Quiz evaluation committed successfully: resultId ${resultId} for student ${studentId}`);

    // Trigger automatic XP awards
    try {
      const xpService = require('../services/xpService');
      await xpService.awardXp(studentId, 'quizCompletion', null, {
        fullName: req.userDoc.fullName,
        school: req.userDoc.school,
        class: req.userDoc.class,
        description: `Completed quiz: ${quiz.title}. Percentage score: ${evaluation.percentage}%`
      });

      // Check for perfect score bonus
      if (evaluation.percentage === 100) {
        await xpService.awardXp(studentId, 'perfectQuizBonus', null, {
          fullName: req.userDoc.fullName,
          school: req.userDoc.school,
          class: req.userDoc.class,
          description: `Perfect Score Bonus on quiz: ${quiz.title}!`
        });

        // Auto issue Quiz Excellence Certificate
        try {
          const certificateService = require('../services/certificateService');
          await certificateService.issueCertificate(studentId, 'quiz_excellence');
        } catch (certErr) {
          console.error('Error auto-issuing quiz excellence certificate:', certErr);
        }
      }
    } catch (xpErr) {
      console.error('Error triggering quiz completion XP:', xpErr);
    }

    res.redirect(`/student/quiz/result/${resultId}?success=Quiz+submitted+successfully!`);
  } catch (error) {
    console.error('Error submitting quiz attempt:', error);
    res.redirect('/student/quiz/quiz-list?error=Failed+to+evaluate+submission.');
  }
};

// Render final score report view with details and question review (if settings allow)
exports.getResultSheet = async (req, res) => {
  const resultId = req.params.id;
  const userId = req.userDoc.uid;
  const userRole = req.userDoc.role;

  try {
    const resultDoc = await db.collection('quizResults').doc(resultId).get();
    if (!resultDoc.exists) {
      return res.redirect('/student/quiz/quiz-list?error=Result+not+found.');
    }

    const result = resultDoc.data();
    
    // Security check: Only the student or a teacher/admin can view this result
    if (result.studentId !== userId && userRole === 'student') {
      return res.redirect('/student/quiz/quiz-list?error=Unauthorized+result+access.');
    }

    const quiz = await getQuiz(result.quizId);
    if (!quiz) {
      return res.redirect('/student/quiz/quiz-list?error=Quiz+associated+with+result+not+found.');
    }

    // Fetch attempt details for answers overlay
    const attemptSnap = await db.collection('quizAttempts')
      .where('quizId', '==', result.quizId)
      .where('studentId', '==', result.studentId)
      .where('attemptNumber', '==', result.attemptNumber)
      .limit(1)
      .get();
    
    const attempt = !attemptSnap.empty ? attemptSnap.docs[0].data() : null;

    // Fetch questions to show review and explanations (if permitted by settings or teacher request)
    let questions = [];
    if (quiz.showCorrectAnswers || quiz.showExplanations || userRole !== 'student') {
      questions = await getQuizQuestions(result.quizId);
    }

    res.render('quiz-result', {
      title: `Result - ${quiz.title}`,
      result,
      quiz,
      attempt,
      questions,
      success: req.query.success || null
    });
  } catch (error) {
    console.error('Error loading result sheet:', error);
    res.redirect('/student/quiz/quiz-list?error=Error+loading+score+report.');
  }
};
