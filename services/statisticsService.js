/**
 * Statistics Service
 * Compiles mathematical averages and distributions for system dashboard cards.
 */

const { db } = require('../config/firebase');

/**
 * Fetch dynamic XP distribution boundaries across users.
 */
const getPlatformXpDistribution = async () => {
  try {
    const snap = await db.collection('userProgress').get();
    const students = snap.docs.map(doc => doc.data());

    const brackets = {
      '0-100 XP': 0,
      '101-300 XP': 0,
      '301-500 XP': 0,
      '500+ XP': 0
    };

    students.forEach(s => {
      const xp = s.totalXp || 0;
      if (xp <= 100) brackets['0-100 XP']++;
      else if (xp <= 300) brackets['101-300 XP']++;
      else if (xp <= 500) brackets['301-500 XP']++;
      else brackets['500+ XP']++;
    });

    return brackets;
  } catch (error) {
    console.error('Error compiling platform XP stats:', error);
    return { '0-100 XP': 0, '101-300 XP': 0, '301-500 XP': 0, '500+ XP': 0 };
  }
};

module.exports = {
  getPlatformXpDistribution
};
