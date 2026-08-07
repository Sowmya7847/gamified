/**
 * Achievement Service
 * Manages daily logins, weekly/monthly login streaks tracking, and user metric calculations.
 * Groups Firestore transaction reads before writes.
 */

const { db, admin } = require('../config/firebase');
const xpService = require('./xpService');

const getLocalDateString = (date = new Date()) => {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const getYesterdayDateString = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/**
 * Validates and triggers daily login rewards.
 * Prevents duplicate payouts on the same day.
 * @param {string} userId - Target student user ID.
 * @param {object} studentDetails - Student name, school, class context.
 */
const checkDailyLogin = async (userId, studentDetails = {}) => {
  if (!userId) return { success: false, reason: 'Missing user context.' };

  const progressRef = db.collection('userProgress').doc(userId);
  const achievementsRef = db.collection('achievements').doc(userId);
  const todayStr = getLocalDateString();
  const yesterdayStr = getYesterdayDateString();

  try {
    let result = { success: false, alreadyAwarded: false };

    await db.runTransaction(async (transaction) => {
      // === 1. ALL READS FIRST ===
      const progressDoc = await transaction.get(progressRef);
      const achDoc = await transaction.get(achievementsRef);

      // === 2. CALCULATE PROGRESS DETAILS ===
      let progress = {
        userId,
        fullName: studentDetails.fullName || 'Eco Explorer',
        school: studentDetails.school || 'Eco Academy',
        class: studentDetails.class || 'Default Class',
        totalXp: 0,
        level: 1,
        lastLoginDateStr: '',
        currentStreak: 0,
        highestStreak: 0
      };

      if (progressDoc.exists) {
        progress = { ...progress, ...progressDoc.data() };
      }

      // Check if already claimed today
      if (progress.lastLoginDateStr === todayStr) {
        result = { success: false, alreadyAwarded: true, currentStreak: progress.currentStreak };
        return;
      }

      // Streak tracking logic
      let newStreak = 1;
      if (progress.lastLoginDateStr === yesterdayStr) {
        newStreak = (progress.currentStreak || 0) + 1;
      }

      progress.currentStreak = newStreak;
      if (newStreak > (progress.highestStreak || 0)) {
        progress.highestStreak = newStreak;
      }
      progress.lastLoginDateStr = todayStr;
      progress.lastLoginDate = new Date();

      // === 3. CALCULATE ACHIEVEMENTS DETAILS ===
      let achievements = {
        userId,
        lessonsCount: 0,
        quizzesCount: 0,
        challengesCount: 0,
        badgesCount: 0,
        xpCount: 0,
        dailyLoginsCount: 0,
        weeklyStreaksCount: 0,
        monthlyStreaksCount: 0
      };

      if (achDoc.exists) {
        achievements = { ...achievements, ...achDoc.data() };
      }

      achievements.dailyLoginsCount = (achievements.dailyLoginsCount || 0) + 1;
      achievements.currentStreak = newStreak;
      if (newStreak > (achievements.highestStreak || 0)) {
        achievements.highestStreak = newStreak;
      }

      // Check weekly/monthly streak thresholds
      let awardWeeklyBonus = false;
      if (newStreak % 7 === 0) {
        achievements.weeklyStreaksCount = (achievements.weeklyStreaksCount || 0) + 1;
        awardWeeklyBonus = true;
      }
      if (newStreak % 30 === 0) {
        achievements.monthlyStreaksCount = (achievements.monthlyStreaksCount || 0) + 1;
      }

      // === 4. WRITE ALL MUTATIONS LAST ===
      transaction.set(progressRef, progress, { merge: true });
      transaction.set(achievementsRef, achievements, { merge: true });

      result = {
        success: true,
        alreadyAwarded: false,
        currentStreak: newStreak,
        highestStreak: progress.highestStreak,
        awardWeeklyBonus
      };
    });

    // 5. Award daily login XP outside transaction
    if (result.success && !result.alreadyAwarded) {
      console.log(`Awarding daily login XP to student ${userId}...`);
      await xpService.awardXp(userId, 'dailyLogin', null, {
        fullName: studentDetails.fullName,
        school: studentDetails.school,
        class: studentDetails.class,
        description: `Claimed Daily Login Reward. Current streak: ${result.currentStreak} days.`
      });

      if (result.awardWeeklyBonus) {
        console.log(`Awarding weekly streak bonus XP to student ${userId}...`);
        await xpService.awardXp(userId, 'weeklyStreakBonus', null, {
          fullName: studentDetails.fullName,
          school: studentDetails.school,
          class: studentDetails.class,
          description: `Weekly Login Streak Completed! Bonus XP unlocked.`
        });
      }
    }

    return result;
  } catch (error) {
    console.error('Error handling daily login:', error);
    throw error;
  }
};

/**
 * Increment a general user achievement counter.
 * @param {string} userId - Target student user ID.
 * @param {string} counterKey - Key inside achievements document.
 * @param {number} incrementVal - Value to increment by.
 */
const incrementAchievementCounter = async (userId, counterKey, incrementVal = 1) => {
  const ref = db.collection('achievements').doc(userId);
  try {
    await ref.set({
      userId,
      [counterKey]: admin.firestore.FieldValue.increment(incrementVal)
    }, { merge: true });
  } catch (error) {
    console.error('Error incrementing achievement:', error);
  }
};

module.exports = {
  checkDailyLogin,
  incrementAchievementCounter
};
