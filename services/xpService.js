/**
 * XP Service
 * Manages awarding XP based on dynamic configurations, tracking level progression,
 * and checking for level-up actions inside Firestore transactions.
 * Groups reads before writes to respect Firestore transaction rules.
 */

const { db, admin } = require('../config/firebase');
const levelService = require('./levelService');

let xpConfigCache = null;

/**
 * Load XP configuration values from Firestore and cache them.
 */
const loadXpConfig = async (forceReload = false) => {
  if (xpConfigCache && !forceReload) return xpConfigCache;

  try {
    const doc = await db.collection('xpConfig').doc('values').get();
    if (doc.exists) {
      xpConfigCache = doc.data();
      return xpConfigCache;
    }
    
    // Seed defaults if doc doesn't exist yet
    const defaults = {
      lessonCompletion: 50,
      quizCompletion: 30,
      perfectQuizBonus: 20,
      challengeCompletion: 100,
      dailyLogin: 10,
      weeklyStreakBonus: 50
    };
    await db.collection('xpConfig').doc('values').set(defaults);
    xpConfigCache = defaults;
    return xpConfigCache;
  } catch (error) {
    console.error('Error loading XP config, using defaults:', error);
    return {
      lessonCompletion: 50,
      quizCompletion: 30,
      perfectQuizBonus: 20,
      challengeCompletion: 100,
      dailyLogin: 10,
      weeklyStreakBonus: 50
    };
  }
};

/**
 * Award XP to a user. Runs inside a Firestore transaction.
 * @param {string} userId - Target student user ID.
 * @param {string} actionKey - Key from xpConfig (e.g. 'lessonCompletion').
 * @param {number} [customXp] - Optional custom XP to override.
 * @param {object} [details] - Metadata to describe activity logs (e.g., { quizTitle, quizId }).
 */
const awardXp = async (userId, actionKey, customXp = null, details = {}) => {
  if (!userId) throw new Error('User ID is required to award XP.');

  const config = await loadXpConfig();
  let xpToAward = customXp !== null ? Number(customXp) : (config[actionKey] || 0);

  if (xpToAward <= 0) return;

  const progressRef = db.collection('userProgress').doc(userId);
  const achievementsRef = db.collection('achievements').doc(userId);
  const logRef = db.collection('activityLogs').doc();
  const lvlLogRef = db.collection('activityLogs').doc();

  try {
    await db.runTransaction(async (transaction) => {
      // === 1. ALL READS FIRST ===
      const progressDoc = await transaction.get(progressRef);
      const achDoc = await transaction.get(achievementsRef);

      // === 2. CALCULATE PROGRESS DETAILS ===
      let progress = {
        userId,
        fullName: details.fullName || 'Eco Explorer',
        school: details.school || 'Eco Academy',
        class: details.class || 'Default Class',
        totalXp: 0,
        level: 1,
        levelUpPending: false,
        lastLoginDate: null,
        currentStreak: 0,
        highestStreak: 0
      };

      if (progressDoc.exists) {
        progress = { ...progress, ...progressDoc.data() };
      }

      const prevXp = progress.totalXp;
      const nextXp = prevXp + xpToAward;
      progress.totalXp = nextXp;

      const nextLevelDetails = await levelService.getLevelForXp(nextXp);
      const isLevelUp = nextLevelDetails.level > progress.level;

      if (isLevelUp) {
        progress.level = nextLevelDetails.level;
        progress.levelUpPending = true;
      }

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

      achievements.xpCount = (achievements.xpCount || 0) + xpToAward;

      if (actionKey === 'lessonCompletion') achievements.lessonsCount = (achievements.lessonsCount || 0) + 1;
      if (actionKey === 'quizCompletion') achievements.quizzesCount = (achievements.quizzesCount || 0) + 1;
      if (actionKey === 'challengeCompletion') achievements.challengesCount = (achievements.challengesCount || 0) + 1;
      if (actionKey === 'dailyLogin') achievements.dailyLoginsCount = (achievements.dailyLoginsCount || 0) + 1;

      // === 4. WRITE ALL MUTATIONS LAST ===
      transaction.set(progressRef, progress, { merge: true });
      transaction.set(achievementsRef, achievements, { merge: true });

      const activityType = isLevelUp ? 'Level Up' : actionKey.replace(/([A-Z])/g, ' $1').trim();
      transaction.set(logRef, {
        logId: logRef.id,
        userId,
        activityType,
        description: details.description || `Earned ${xpToAward} XP for ${actionKey}`,
        pointsAwarded: xpToAward,
        timestamp: new Date()
      });

      if (isLevelUp) {
        transaction.set(lvlLogRef, {
          logId: lvlLogRef.id,
          userId,
          activityType: 'Level Up',
          description: `Leveled up to Level ${progress.level}! Title unlocked: ${nextLevelDetails.title}`,
          pointsAwarded: 0,
          timestamp: new Date()
        });
      }
    });

    // Check Badge achievements asynchronously after transaction commits
    const badgeService = require('./badgeService');
    await badgeService.checkAndAwardBadges(userId);

    // Auto issue Course Champion Certificate if user reached level 5
    try {
      const progressDoc = await db.collection('userProgress').doc(userId).get();
      if (progressDoc.exists && progressDoc.data().level >= 5) {
        const certificateService = require('./certificateService');
        await certificateService.issueCertificate(userId, 'champion');
      }
    } catch (certErr) {
      console.error('Error auto-issuing Course Champion certificate:', certErr);
    }

  } catch (error) {
    console.error('Error awarding XP in transaction:', error);
    throw error;
  }
};

module.exports = {
  loadXpConfig,
  awardXp
};
