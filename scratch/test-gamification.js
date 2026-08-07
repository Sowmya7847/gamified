/**
 * Gamification Integration Test Runner
 * Simulates awarding XP, daily login streaks, level transitions, badge checks, and rankings.
 */

const { db, admin } = require('../config/firebase');
const xpService = require('../services/xpService');
const levelService = require('../services/levelService');
const badgeService = require('../services/badgeService');
const achievementService = require('../services/achievementService');
const leaderboardService = require('../services/leaderboardService');

async function runTests() {
  console.log('--- STARTING PLATFORM GAMIFICATION INTEGRATION TESTS ---');

  const testUserId = 'test_student_gamer_999';

  try {
    // 1. Clean up old test data
    console.log('Cleaning up old test data...');
    await db.collection('userProgress').doc(testUserId).delete();
    await db.collection('achievements').doc(testUserId).delete();
    await db.collection('userBadges').doc(`${testUserId}_eco_beginner`).delete();
    await db.collection('userBadges').doc(`${testUserId}_bronze_shield`).delete();
    await db.collection('userBadges').doc(`${testUserId}_quiz_novice`).delete();
    
    // Clean activity logs for test user
    const logsSnap = await db.collection('activityLogs').where('userId', '==', testUserId).get();
    const batch = db.batch();
    logsSnap.docs.forEach(doc => batch.delete(doc.ref));
    await batch.commit();
    console.log('✔ Cleanup complete.');

    // 2. Test Level Lookup Extrapolator
    console.log('Testing level threshold checks...');
    const lvl1 = await levelService.getLevelForXp(50);
    console.log(`XP 50 maps to level: ${lvl1.level} (Title: ${lvl1.title})`);
    if (lvl1.level !== 1) throw new Error('Level 1 boundary matching failed.');

    const lvl2 = await levelService.getLevelForXp(120);
    console.log(`XP 120 maps to level: ${lvl2.level} (Title: ${lvl2.title})`);
    if (lvl2.level !== 2) throw new Error('Level 2 boundary matching failed.');

    const lvl6Extrapolated = await levelService.getLevelForXp(1450);
    console.log(`XP 1450 maps to level: ${lvl6Extrapolated.level} (Title: ${lvl6Extrapolated.title})`);
    if (lvl6Extrapolated.level !== 6) throw new Error('Extrapolated Level 6 matching failed.');
    console.log('✔ Level boundary assertions passed.');

    // 3. Test Awarding XP & Level Up Progression
    console.log('Testing XP Award and Level up progression...');
    // Award 50 XP (Lesson Completion) 
    // This triggers "Eco Beginner" badge (+50 XP) bringing total to 100 XP.
    // Reaching 100 XP triggers "Bronze Shield" badge (+50 XP) bringing total to 150 XP.
    // 150 XP levels user up to Level 2 (requires 100 XP).
    await xpService.awardXp(testUserId, 'lessonCompletion', null, {
      fullName: 'Test Gamer',
      school: 'Eco Academy',
      class: 'Class 10A',
      description: 'Completed Lesson 1: Introduction to Ecology.'
    });

    // Wait short delay to allow async badge evaluations to commit
    await new Promise(resolve => setTimeout(resolve, 1500));

    let progressDoc = await db.collection('userProgress').doc(testUserId).get();
    let progress = progressDoc.data();
    console.log(`User XP: ${progress.totalXp}, Level: ${progress.level}`);
    if (progress.totalXp !== 150 || progress.level !== 2) {
      throw new Error('Initial XP awarding + chain badge unlocks failed.');
    }

    // Award 120 XP (Quiz Completion) - total 150 + 120 = 270 XP.
    // This triggers "Eco Explorer" (quiz_novice) badge (+50 XP) bringing total to 320 XP.
    // 320 XP levels user up to Level 3 (requires 250 XP).
    await xpService.awardXp(testUserId, 'quizCompletion', 120, {
      fullName: 'Test Gamer',
      school: 'Eco Academy',
      class: 'Class 10A',
      description: 'Completed Ecosystem quiz with 120%.'
    });

    // Wait short delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    progressDoc = await db.collection('userProgress').doc(testUserId).get();
    progress = progressDoc.data();
    console.log(`User XP: ${progress.totalXp}, Level: ${progress.level}, LevelUpPending: ${progress.levelUpPending}`);
    if (progress.totalXp !== 320 || progress.level !== 3 || !progress.levelUpPending) {
      throw new Error('Level Up progression transaction checks failed.');
    }
    console.log('✔ XP award and Level Up assertions passed.');

    // 4. Test Daily Login and Streak Prevention Rules
    console.log('Testing Daily Login streak rules...');
    
    // First daily login trigger
    const login1 = await achievementService.checkDailyLogin(testUserId, {
      fullName: 'Test Gamer',
      school: 'Eco Academy',
      class: 'Class 10A'
    });
    console.log('First login result (expect success):', login1);
    if (!login1.success || login1.alreadyAwarded || login1.currentStreak !== 1) {
      throw new Error('First daily login failed.');
    }

    // Attempting second login today (expect duplicate prevention)
    const login2 = await achievementService.checkDailyLogin(testUserId, {
      fullName: 'Test Gamer',
      school: 'Eco Academy',
      class: 'Class 10A'
    });
    console.log('Second login same day (expect already claimed):', login2);
    if (login2.success || !login2.alreadyAwarded) {
      throw new Error('Daily login duplicate protection failed.');
    }

    // Simulate yesterday login to test streak increments
    console.log('Simulating yesterday login date details...');
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const pad = (n) => String(n).padStart(2, '0');
    const yesterdayStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    // Set lastLoginDateStr to yesterday in database
    await db.collection('userProgress').doc(testUserId).update({
      lastLoginDateStr: yesterdayStr
    });

    // Claim login reward again (expect streak increments to 2)
    const login3 = await achievementService.checkDailyLogin(testUserId, {
      fullName: 'Test Gamer',
      school: 'Eco Academy',
      class: 'Class 10A'
    });
    console.log('Streak login result (expect streak=2):', login3);
    if (!login3.success || login3.alreadyAwarded || login3.currentStreak !== 2) {
      throw new Error('Streak increments failed.');
    }
    console.log('✔ Daily login streak and claim limits assertions passed.');

    // 5. Test Automatic Badges Awards
    console.log('Testing Automatic Badge Awards auditing...');
    const badgesSnap = await db.collection('userBadges')
      .where('userId', '==', testUserId)
      .get();
    
    const unlockedIds = badgesSnap.docs.map(doc => doc.data().badgeId);
    console.log('Unlocked Badges IDs list:', unlockedIds);

    if (!unlockedIds.includes('bronze_shield')) {
      throw new Error('Bronze Shield badge was not awarded automatically on reaching XP threshold.');
    }
    if (!unlockedIds.includes('eco_beginner')) {
      throw new Error('Eco Beginner badge was not awarded automatically on lesson count threshold.');
    }
    console.log('✔ Automatic Badge audit checks passed.');

    // 6. Verify Leaderboard listings
    console.log('Testing dynamic Leaderboard sort and list order...');
    const leaderboard = await leaderboardService.getLeaderboard('global', '', 'totalXp');
    console.log('Leaderboard listing (first item):', leaderboard[0]);
    if (leaderboard.length === 0 || !leaderboard[0].fullName) {
      throw new Error('Leaderboard service returned empty rankings.');
    }
    console.log('✔ Leaderboard service checks passed.');

    // 7. Cleanup
    console.log('Cleaning up mock test student logs...');
    await db.collection('userProgress').doc(testUserId).delete();
    await db.collection('achievements').doc(testUserId).delete();
    await db.collection('userBadges').doc(`${testUserId}_eco_beginner`).delete();
    await db.collection('userBadges').doc(`${testUserId}_bronze_shield`).delete();
    await db.collection('userBadges').doc(`${testUserId}_quiz_novice`).delete();
    
    const cleanLogsSnap = await db.collection('activityLogs').where('userId', '==', testUserId).get();
    const cleanBatch = db.batch();
    cleanLogsSnap.docs.forEach(doc => cleanBatch.delete(doc.ref));
    await cleanBatch.commit();
    console.log('✔ Test student logs cleared.');

    console.log('--- ALL GAMIFICATION INTEGRATION TESTS PASSED SUCCESSFULLY! ---');
  } catch (error) {
    console.error('❌ INTEGRATION TEST FAILED:', error);
    process.exit(1);
  }
}

runTests();
