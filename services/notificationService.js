/**
 * Notification Service
 * Creates, retrieves, and marks notifications as read in Firestore.
 */

const { db } = require('../config/firebase');
const { v4: uuidv4 } = require('uuid');

// Notification types
const TYPES = {
  ASSIGNMENT: 'assignment',
  TEST: 'test',
  LIVE_CLASS: 'live_class',
  ANNOUNCEMENT: 'announcement',
  GRADE: 'grade',
  SYSTEM: 'system',
  TEACHER_APPROVAL: 'teacher_approval'
};

/**
 * Create a notification for a specific user or broadcast to all users
 */
exports.createNotification = async ({ recipientId, title, message, type = 'system', link = null, broadcast = false }) => {
  const id = uuidv4();
  const notification = {
    id,
    recipientId: broadcast ? null : (recipientId || null),
    broadcast: broadcast || false,
    title,
    message,
    type,
    link: link || null,
    read: false,
    createdAt: new Date()
  };

  await db.collection('notifications').doc(id).set(notification);
  return notification;
};

/**
 * Get notifications for a specific user (personal + broadcasts)
 */
exports.getNotificationsForUser = async (recipientId, limit = 20) => {
  const [personalSnap, broadcastSnap] = await Promise.all([
    db.collection('notifications')
      .where('recipientId', '==', recipientId)
      .limit(limit)
      .get(),
    db.collection('notifications')
      .where('broadcast', '==', true)
      .limit(10)
      .get()
  ]);

  const personal = personalSnap.docs.map(d => d.data());
  const broadcast = broadcastSnap.docs.map(d => d.data());

  // Merge and sort
  const all = [...personal, ...broadcast].sort((a, b) => {
    const ta = a.createdAt?._seconds || new Date(a.createdAt || 0).getTime() / 1000;
    const tb = b.createdAt?._seconds || new Date(b.createdAt || 0).getTime() / 1000;
    return tb - ta;
  });

  return all.slice(0, limit);
};

/**
 * Mark a notification as read (with ownership enforcement)
 */
exports.markAsRead = async (notificationId, recipientId) => {
  const ref = db.collection('notifications').doc(notificationId);
  const doc = await ref.get();
  if (!doc.exists) return false;
  if (doc.data().recipientId !== recipientId && doc.data().broadcast !== true) return false;
  
  await ref.update({ 
    read: true, 
    updatedAt: new Date() 
  });
  return true;
};

/**
 * Delete a notification (with ownership enforcement)
 */
exports.deleteNotification = async (notificationId, recipientId) => {
  const ref = db.collection('notifications').doc(notificationId);
  const doc = await ref.get();
  if (!doc.exists) return false;
  if (doc.data().recipientId !== recipientId && doc.data().broadcast !== true) return false;
  
  await ref.delete();
  return true;
};

/**
 * Mark all notifications as read for a user
 */
exports.markAllAsRead = async (recipientId) => {
  const snap = await db.collection('notifications')
    .where('recipientId', '==', recipientId)
    .get();

  const unread = snap.docs.filter(doc => doc.data().read === false);
  if (unread.length === 0) return;

  const batch = db.batch();
  unread.forEach(doc => {
    batch.update(doc.ref, { 
      read: true,
      updatedAt: new Date()
    });
  });
  await batch.commit();
};

/**
 * Count unread notifications for a user
 */
exports.getUnreadCount = async (recipientId) => {
  const snap = await db.collection('notifications')
    .where('recipientId', '==', recipientId)
    .get();
  return snap.docs.filter(doc => doc.data().read === false).length;
};

/**
 * Helper: Notify teacher approval
 */
exports.notifyTeacherApproval = async (teacherId, status) => {
  const msg = status === 'active'
    ? 'Your teacher registration has been approved! You can now log in.'
    : `Your teacher registration status changed to: ${status}.`;
    
  await exports.createNotification({
    recipientId: teacherId,
    title: 'Registration Status Update',
    message: msg,
    type: TYPES.TEACHER_APPROVAL,
    link: '/login'
  });
};

/**
 * Helper: Notify assignment created
 */
exports.notifyNewAssignment = async (studentIds, assignmentTitle, assignmentId) => {
  const promises = studentIds.map(sid => exports.createNotification({
    recipientId: sid,
    title: 'New Assignment Posted',
    message: `New assignment: "${assignmentTitle}". Submit before the due date.`,
    type: TYPES.ASSIGNMENT,
    link: `/homework/${assignmentId}/submit`
  }));
  await Promise.all(promises);
};

/**
 * Helper: Notify assignment graded
 */
exports.notifyGraded = async (studentId, assignmentTitle, marks) => {
  await exports.createNotification({
    recipientId: studentId,
    title: 'Assignment Graded',
    message: `Your submission for "${assignmentTitle}" has been graded. Score: ${marks}`,
    type: TYPES.GRADE,
    link: '/homework'
  });
};

/**
 * Helper: Notify live class scheduled
 */
exports.notifyLiveClass = async (studentIds, classTitle, classId, scheduledAt) => {
  const dateStr = new Date(scheduledAt).toLocaleString();
  const promises = studentIds.map(sid => exports.createNotification({
    recipientId: sid,
    title: 'Live Class Scheduled',
    message: `"${classTitle}" is scheduled for ${dateStr}. Don't miss it!`,
    type: TYPES.LIVE_CLASS,
    link: `/live-classes/${classId}`
  }));
  await Promise.all(promises);
};

exports.TYPES = TYPES;
