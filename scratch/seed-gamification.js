/**
 * Seeding Script for Gamification Module
 * Seeds xpConfig values, level thresholds, and badges definitions to Firestore.
 */

const { db } = require('../config/firebase');

const XP_CONFIG = {
  lessonCompletion: 50,
  quizCompletion: 30,
  perfectQuizBonus: 20,
  challengeCompletion: 100,
  dailyLogin: 10,
  weeklyStreakBonus: 50
};

const LEVELS = [
  { level: 1, minXp: 0, maxXp: 99, badgeColor: 'secondary', title: 'Eco Novice', rewardDescription: 'Initial Entry Level' },
  { level: 2, minXp: 100, maxXp: 249, badgeColor: 'info', title: 'Green Cadet', rewardDescription: 'Unlock Easy Quizzes' },
  { level: 3, minXp: 250, maxXp: 499, badgeColor: 'success', title: 'Eco Guardian', rewardDescription: 'Unlock Medium Challenges' },
  { level: 4, minXp: 500, maxXp: 799, badgeColor: 'warning', title: 'Sustainability Scout', rewardDescription: 'Unlock Hard Quizzes' },
  { level: 5, minXp: 800, maxXp: 1199, badgeColor: 'danger', title: 'Earth Champion', rewardDescription: 'Unlock Hard Challenges' }
];

const BADGES = [
  {
    badgeId: 'eco_beginner',
    title: 'Eco Beginner',
    description: 'Completed your first lesson.',
    icon: 'bi-book-fill',
    color: 'success',
    category: 'Learning',
    criteria: { type: 'lessons_completed', value: 1 },
    xpReward: 50
  },
  {
    badgeId: 'eco_learner',
    title: 'Eco Learner',
    description: 'Completed 10 interactive lessons.',
    icon: 'bi-journals',
    color: 'info',
    category: 'Learning',
    criteria: { type: 'lessons_completed', value: 10 },
    xpReward: 150
  },
  {
    badgeId: 'quiz_novice',
    title: 'Eco Explorer',
    description: 'Completed your first quiz.',
    icon: 'bi-puzzle-fill',
    color: 'primary',
    category: 'Quiz',
    criteria: { type: 'quizzes_completed', value: 1 },
    xpReward: 50
  },
  {
    badgeId: 'quiz_master',
    title: 'Quiz Master',
    description: 'Completed 10 environmental quizzes.',
    icon: 'bi-trophy-fill',
    color: 'warning',
    category: 'Quiz',
    criteria: { type: 'quizzes_completed', value: 10 },
    xpReward: 200
  },
  {
    badgeId: 'challenge_novice',
    title: 'Eco Volunteer',
    description: 'Accepted and completed your first eco-challenge.',
    icon: 'bi-tree-fill',
    color: 'success',
    category: 'Challenge',
    criteria: { type: 'challenges_completed', value: 1 },
    xpReward: 100
  },
  {
    badgeId: 'challenge_champion',
    title: 'Challenge Champion',
    description: 'Completed 10 eco-challenges.',
    icon: 'bi-award-fill',
    color: 'danger',
    category: 'Challenge',
    criteria: { type: 'challenges_completed', value: 10 },
    xpReward: 300
  },
  {
    badgeId: 'bronze_shield',
    title: 'Bronze Shield',
    description: 'Earned a total of 100 XP.',
    icon: 'bi-shield-fill',
    color: 'bronze',
    category: 'Special',
    criteria: { type: 'xp_earned', value: 100 },
    xpReward: 50
  },
  {
    badgeId: 'silver_shield',
    title: 'Silver Shield',
    description: 'Earned a total of 500 XP.',
    icon: 'bi-shield-shaded',
    color: 'silver',
    category: 'Special',
    criteria: { type: 'xp_earned', value: 500 },
    xpReward: 100
  },
  {
    badgeId: 'green_warrior',
    title: 'Green Warrior',
    description: 'Reached 1000 XP milestones.',
    icon: 'bi-shield-fill-check',
    color: 'success',
    category: 'Special',
    criteria: { type: 'xp_earned', value: 1000 },
    xpReward: 250
  },
  {
    badgeId: 'streak_30',
    title: 'Streak King',
    description: 'Maintained a 30-day login streak.',
    icon: 'bi-lightning-charge-fill',
    color: 'warning',
    category: 'Streak',
    criteria: { type: 'highest_streak', value: 30 },
    xpReward: 500
  }
];

async function seed() {
  console.log('--- STARTING PLATFORM GAMIFICATION SEEDING ---');

  try {
    // 1. Seed XP Config
    console.log('Seeding xpConfig values...');
    await db.collection('xpConfig').doc('values').set(XP_CONFIG);
    console.log('✔ xpConfig seeded.');

    // 2. Seed Levels
    console.log('Seeding levels threshold table...');
    const levelsBatch = db.batch();
    LEVELS.forEach(lvl => {
      const ref = db.collection('levels').doc(String(lvl.level));
      levelsBatch.set(ref, lvl);
    });
    await levelsBatch.commit();
    console.log('✔ levels configuration table seeded.');

    // 3. Seed Badges
    console.log('Seeding default badges collections...');
    const badgesBatch = db.batch();
    BADGES.forEach(badge => {
      const ref = db.collection('badges').doc(badge.badgeId);
      badgesBatch.set(ref, {
        ...badge,
        createdAt: new Date()
      });
    });
    await badgesBatch.commit();
    console.log('✔ badges configuration table seeded.');

    console.log('--- SEEDING COMPLETED SUCCESSFULLY ---');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

seed();
