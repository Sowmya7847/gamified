/**
 * Level Service
 * Manages database-driven level boundaries, badge colors, titles, and XP mappings.
 */

const { db } = require('../config/firebase');

let levelsCache = null;

/**
 * Load levels configuration from Firestore and cache them.
 */
const loadLevels = async (forceReload = false) => {
  if (levelsCache && !forceReload) return levelsCache;

  try {
    const snap = await db.collection('levels').get();
    const levels = snap.docs.map(doc => doc.data());
    
    // Sort ascending by level number
    levels.sort((a, b) => a.level - b.level);
    
    levelsCache = levels;
    return levelsCache;
  } catch (error) {
    console.error('Error loading levels config from Firestore:', error);
    // Fallback static configuration if database is empty/unavailable
    return [
      { level: 1, minXp: 0, maxXp: 99, badgeColor: 'secondary', title: 'Eco Novice', rewardDescription: 'Initial Level' },
      { level: 2, minXp: 100, maxXp: 249, badgeColor: 'info', title: 'Green Cadet', rewardDescription: 'Unlock Easy Quizzes' },
      { level: 3, minXp: 250, maxXp: 499, badgeColor: 'success', title: 'Eco Guardian', rewardDescription: 'Unlock Medium Challenges' },
      { level: 4, minXp: 500, maxXp: 799, badgeColor: 'warning', title: 'Sustainability Scout', rewardDescription: 'Unlock Hard Quizzes' },
      { level: 5, minXp: 800, maxXp: 1199, badgeColor: 'danger', title: 'Earth Champion', rewardDescription: 'Unlock Hard Challenges' }
    ];
  }
};

/**
 * Determine level details for a specific XP value.
 * Extrapolates higher levels automatically if XP exceeds maximum configured database value.
 */
const getLevelForXp = async (xp) => {
  const levels = await loadLevels();
  
  if (levels.length === 0) {
    return { level: 1, minXp: 0, maxXp: 99, badgeColor: 'secondary', title: 'Eco Novice', rewardDescription: '' };
  }

  // Find defined level in cache
  for (let i = 0; i < levels.length; i++) {
    const levelDoc = levels[i];
    if (xp >= levelDoc.minXp && xp <= levelDoc.maxXp) {
      return levelDoc;
    }
  }

  // Extrapolate for levels beyond cache
  const lastLevel = levels[levels.length - 1];
  if (xp < lastLevel.minXp) {
    return levels[0]; // fallback
  }

  let currentLevelNum = lastLevel.level;
  let currentMinXp = lastLevel.minXp;
  let currentMaxXp = lastLevel.maxXp;

  // Each extrapolated level requires an extra step of XP
  while (xp > currentMaxXp) {
    currentLevelNum++;
    const step = (currentLevelNum * 100); // Level 6 step is 600, etc.
    currentMinXp = currentMaxXp + 1;
    currentMaxXp = currentMinXp + step - 1;
  }

  return {
    level: currentLevelNum,
    minXp: currentMinXp,
    maxXp: currentMaxXp,
    badgeColor: 'dark',
    title: `Eco Master Lvl ${currentLevelNum}`,
    rewardDescription: 'Global Sustainability Leader'
  };
};

/**
 * Fetch specifications for a level number.
 */
const getLevelDetails = async (levelNumber) => {
  const levels = await loadLevels();
  const defined = levels.find(l => l.level === Number(levelNumber));
  if (defined) return defined;

  // Extrapolate details
  const lastLevel = levels[levels.length - 1];
  let currentLevelNum = lastLevel.level;
  let currentMinXp = lastLevel.minXp;
  let currentMaxXp = lastLevel.maxXp;

  while (currentLevelNum < levelNumber) {
    currentLevelNum++;
    const step = (currentLevelNum * 100);
    currentMinXp = currentMaxXp + 1;
    currentMaxXp = currentMinXp + step - 1;
  }

  return {
    level: currentLevelNum,
    minXp: currentMinXp,
    maxXp: currentMaxXp,
    badgeColor: 'dark',
    title: `Eco Master Lvl ${currentLevelNum}`,
    rewardDescription: 'Global Sustainability Leader'
  };
};

module.exports = {
  loadLevels,
  getLevelForXp,
  getLevelDetails
};
