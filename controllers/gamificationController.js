/**
 * Gamification Controller
 * Orchestrates user progression statistics, badge distributions, rankings logs,
 * and handles rendering views.
 */

const { db } = require('../config/firebase');
const leaderboardService = require('../services/leaderboardService');
const levelService = require('../services/levelService');
const activityService = require('../services/activityService');

// Get Leaderboard rankings list
exports.getLeaderboard = async (req, res) => {
  const { scope, sortBy } = req.query;
  const userScope = scope || 'global';
  const sortOption = sortBy || 'totalXp';

  // Extract school/class filters if needed
  let filterVal = '';
  if (userScope === 'school') {
    filterVal = req.userDoc.school || 'Eco Academy';
  } else if (userScope === 'class') {
    filterVal = `${req.userDoc.school || 'Eco Academy'}|${req.userDoc.class || 'Default Class'}`;
  }

  try {
    const list = await leaderboardService.getLeaderboard(userScope, filterVal, sortOption);
    
    // Find current user's placement
    const myPlacement = list.find(s => s.userId === req.userDoc.uid);

    res.render('leaderboard', {
      title: 'Sustainability Leaderboard - EcoPlatform',
      leaderboard: list,
      filters: { scope: userScope, sortBy: sortOption },
      myPlacement: myPlacement || null
    });
  } catch (error) {
    console.error('Leaderboard load error:', error);
    res.redirect('/student/dashboard?error=Failed+to+load+rankings.');
  }
};

// View Badge collections
exports.getBadges = async (req, res) => {
  const userId = req.userDoc.uid;
  try {
    // 1. Fetch badge definitions
    const badgesSnap = await db.collection('badges').get();
    const allBadges = badgesSnap.docs.map(doc => doc.data());

    // 2. Fetch student unlocked badges
    const userBadgesSnap = await db.collection('userBadges')
      .where('userId', '==', userId)
      .get();
    
    const unlockedIds = new Set(userBadgesSnap.docs.map(doc => doc.data().badgeId));

    res.render('badges', {
      title: 'My Eco-Badges - EcoPlatform',
      badges: allBadges,
      unlockedIds
    });
  } catch (error) {
    console.error('Badges view error:', error);
    res.redirect('/student/dashboard?error=Error+loading+badges.');
  }
};

// View stats and achievements
exports.getAchievements = async (req, res) => {
  const userId = req.userDoc.uid;
  try {
    const doc = await db.collection('achievements').doc(userId).get();
    let stats = {
      lessonsCount: 0,
      quizzesCount: 0,
      challengesCount: 0,
      badgesCount: 0,
      xpCount: 0,
      dailyLoginsCount: 0,
      weeklyStreaksCount: 0,
      monthlyStreaksCount: 0
    };

    if (doc.exists) stats = doc.data();

    res.render('achievements', {
      title: 'My Achievements - EcoPlatform',
      stats
    });
  } catch (error) {
    console.error('Achievements load error:', error);
    res.redirect('/student/dashboard?error=Error+loading+achievements.');
  }
};

// View detailed progress log
exports.getProgress = async (req, res) => {
  const userId = req.userDoc.uid;
  try {
    const doc = await db.collection('userProgress').doc(userId).get();
    let progress = {
      totalXp: 0,
      level: 1,
      currentStreak: 0,
      highestStreak: 0
    };

    if (doc.exists) progress = doc.data();

    const lvlDetails = await levelService.getLevelDetails(progress.level);
    const nextLvlDetails = await levelService.getLevelDetails(progress.level + 1);

    res.render('progress', {
      title: 'My Progress - EcoPlatform',
      progress,
      lvlDetails,
      nextLvlDetails
    });
  } catch (error) {
    console.error('Progress view error:', error);
    res.redirect('/student/dashboard?error=Error+loading+progress.');
  }
};

// Render Student XP-Dashboard
exports.getXpDashboard = async (req, res) => {
  const userId = req.userDoc.uid;
  try {
    // 1. Fetch progression stats
    const progDoc = await db.collection('userProgress').doc(userId).get();
    let progress = { totalXp: 0, level: 1, currentStreak: 0, highestStreak: 0, levelUpPending: false };
    if (progDoc.exists) progress = progDoc.data();

    // 2. Fetch level details
    const currentLvl = await levelService.getLevelDetails(progress.level);
    const nextLvl = await levelService.getLevelDetails(progress.level + 1);

    // Calculate progression percentages
    const currentLevelMinXp = currentLvl.minXp;
    const currentLevelMaxXp = currentLvl.maxXp;
    const range = currentLevelMaxXp - currentLevelMinXp + 1;
    const progressInCurrentLevel = progress.totalXp - currentLevelMinXp;
    const xpPercent = Math.min(100, Math.max(0, Math.floor((progressInCurrentLevel / range) * 100)));
    const xpToNext = currentLevelMaxXp - progress.totalXp + 1;

    // Check levelUpPending reset flag if active
    let showConfetti = false;
    if (progress.levelUpPending) {
      showConfetti = true;
      await db.collection('userProgress').doc(userId).update({ levelUpPending: false });
    }

    // 3. Fetch recent timeline logs
    const timeline = await activityService.getTimeline(userId, 8);

    // 4. Fetch unlocked badges
    const userBadgesSnap = await db.collection('userBadges')
      .where('userId', '==', userId)
      .get();
    const unlockedIds = userBadgesSnap.docs.map(doc => doc.data().badgeId);
    
    let recentBadges = [];
    if (unlockedIds.length > 0) {
      const badgesSnap = await db.collection('badges')
        .where('badgeId', 'in', unlockedIds.slice(0, 30))
        .get();
      recentBadges = badgesSnap.docs.map(doc => doc.data());
    }

    // 5. Get current rank
    const globalList = await leaderboardService.getLeaderboard('global', '', 'totalXp');
    const myRankItem = globalList.find(s => s.userId === userId);
    const rankPosition = myRankItem ? myRankItem.rank : 'N/A';

    res.render('student/xp-dashboard', {
      title: 'Eco-Quest Progression Board - EcoPlatform',
      progress,
      currentLvl,
      nextLvl,
      xpPercent,
      xpToNext,
      showConfetti,
      timeline,
      recentBadges: recentBadges.slice(0, 4),
      rankPosition
    });
  } catch (error) {
    console.error('Xp Dashboard error:', error);
    res.redirect('/student/dashboard?error=Error+opening+progression+board.');
  }
};

// Render Teacher Student-Progress roster list
exports.getTeacherStudentProgress = async (req, res) => {
  const teacherId = req.userDoc.uid;
  const school = req.userDoc.school || 'Eco Academy';
  const className = req.userDoc.class || 'Default Class';

  try {
    // Fetch class rankings
    const filterKey = `${school}|${className}`;
    const list = await leaderboardService.getLeaderboard('class', filterKey, 'totalXp');

    res.render('teacher/student-progress', {
      title: 'Class Performance Logs - EcoPlatform',
      students: list,
      classContext: { school, className }
    });
  } catch (error) {
    console.error('Teacher student progress view error:', error);
    res.redirect('/teacher/dashboard?error=Failed+to+load+student+rankings.');
  }
};

// Render Admin Platform-Progress parameters
exports.getAdminPlatformProgress = async (req, res) => {
  try {
    // Gather system-wide totals
    const progressSnap = await db.collection('userProgress').get();
    const studentsCount = progressSnap.size;
    const progressDocs = progressSnap.docs.map(doc => doc.data());

    let totalXpAwarded = 0;
    let sumLevels = 0;

    progressDocs.forEach(p => {
      totalXpAwarded += p.totalXp || 0;
      sumLevels += p.level || 1;
    });

    const avgLevel = studentsCount > 0 ? Number((sumLevels / studentsCount).toFixed(1)) : 1;

    const badgesSnap = await db.collection('userBadges').get();
    const totalBadgesCount = badgesSnap.size;

    // Leaderboard snapshots
    const globalList = await leaderboardService.getLeaderboard('global', '', 'totalXp');

    res.render('admin/platform-progress', {
      title: 'Platform Progression System - EcoPlatform',
      adminStats: {
        totalXpAwarded,
        totalBadgesCount,
        avgLevel,
        studentsCount
      },
      leaderboardSnapshot: globalList.slice(0, 10)
    });
  } catch (error) {
    console.error('Admin platform progress load error:', error);
    res.redirect('/admin/dashboard?error=Failed+to+retrieve+gamification+configurations.');
  }
};
