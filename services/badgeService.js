/**
 * Badge Service
 * Manages badge definitions, automatic badge checks based on student achievements,
 * and awarding badges with XP bonuses.
 */

const { db, admin } = require('../config/firebase');

// Default badges configuration to seed if missing
const DEFAULT_BADGES = [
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

/**
 * Seed default badges configuration into Firestore if empty.
 */
const seedBadgesIfEmpty = async () => {
  try {
    const snap = await db.collection('badges').limit(1).get();
    if (snap.empty) {
      console.log('Seeding default badges definitions...');
      const batch = db.batch();
      DEFAULT_BADGES.forEach(b => {
        const ref = db.collection('badges').doc(b.badgeId);
        batch.set(ref, {
          ...b,
          createdAt: new Date()
        });
      });
      await batch.commit();
      console.log('✔ Badges seeded successfully.');
    }
  } catch (error) {
    console.error('Error seeding badges:', error);
  }
};

/**
 * Audit student achievements stats and award eligible badges.
 * @param {string} userId - Target student user ID.
 */
const checkAndAwardBadges = async (userId) => {
  await seedBadgesIfEmpty();

  try {
    // 1. Fetch student achievements & current badges
    const achDoc = await db.collection('achievements').doc(userId).get();
    if (!achDoc.exists) return;

    const achievements = achDoc.data();
    const totalXp = achievements.xpCount || 0;

    const userBadgesSnap = await db.collection('userBadges')
      .where('userId', '==', userId)
      .get();
    
    const awardedBadgeIds = new Set(userBadgesSnap.docs.map(doc => doc.data().badgeId));

    // 2. Fetch badge definitions
    const badgesSnap = await db.collection('badges').get();
    const badges = badgesSnap.docs.map(doc => doc.data());

    const xpService = require('./xpService');

    // 3. Evaluate criteria for each badge
    for (const badge of badges) {
      if (awardedBadgeIds.has(badge.badgeId)) continue; // Already unlocked

      let isEligible = false;
      const { type, value } = badge.criteria;

      if (type === 'lessons_completed' && achievements.lessonsCount >= value) isEligible = true;
      if (type === 'quizzes_completed' && achievements.quizzesCount >= value) isEligible = true;
      if (type === 'challenges_completed' && achievements.challengesCount >= value) isEligible = true;
      if (type === 'xp_earned' && totalXp >= value) isEligible = true;
      if (type === 'highest_streak' && achievements.highestStreak >= value) isEligible = true;

      // 4. Award badge if eligible
      if (isEligible) {
        console.log(`Awarding badge ${badge.badgeId} to student ${userId}...`);
        
        const userBadgeId = `${userId}_${badge.badgeId}`;
        await db.collection('userBadges').doc(userBadgeId).set({
          userBadgeId,
          userId,
          badgeId: badge.badgeId,
          awardedAt: new Date()
        });

        // Award badge XP reward bonus
        await xpService.awardXp(userId, 'badgeUnlockBonus', badge.xpReward, {
          description: `Unlocked Badge: ${badge.title} (${badge.description})`
        });

        // Update badgesCount inside achievements document
        await db.collection('achievements').doc(userId).update({
          badgesCount: admin.firestore.FieldValue.increment(1)
        });
      }
    }
  } catch (error) {
    console.error('Error during badges check:', error);
  }
};

module.exports = {
  seedBadgesIfEmpty,
  checkAndAwardBadges
};
