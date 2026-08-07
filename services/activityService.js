/**
 * Activity Service
 * Manages writing and reading timeline activity logs.
 */

const { db } = require('../config/firebase');

/**
 * Fetch the timeline logs of a user.
 * @param {string} userId - Target student user ID.
 * @param {number} [limit=15] - Maximum number of logs.
 */
const getTimeline = async (userId, limit = 15) => {
  if (!userId) return [];

  try {
    const snap = await db.collection('activityLogs')
      .where('userId', '==', userId)
      .get();

    const logs = snap.docs.map(doc => doc.data());
    
    // Sort in memory by timestamp descending
    logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    return logs.slice(0, limit);
  } catch (error) {
    console.error('Error fetching activity timeline:', error);
    return [];
  }
};

/**
 * Log a timeline activity manually.
 */
const logActivity = async (userId, activityType, description, pointsAwarded = 0) => {
  try {
    const ref = db.collection('activityLogs').doc();
    const logData = {
      logId: ref.id,
      userId,
      activityType,
      description,
      pointsAwarded,
      timestamp: new Date()
    };
    await ref.set(logData);
    return logData;
  } catch (error) {
    console.error('Error logging activity:', error);
  }
};

module.exports = {
  getTimeline,
  logActivity
};
