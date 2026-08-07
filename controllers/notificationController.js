/**
 * Notification Controller
 * Manages notification listing, marking as read, and sending announcements.
 */

const notificationService = require('../services/notificationService');
const { db } = require('../config/firebase');

// GET /notifications - Show all notifications for current user (HTML page)
exports.getNotifications = async (req, res) => {
  try {
    const notifications = await notificationService.getNotificationsForUser(req.userDoc.uid, 50);

    res.render('notifications/list', {
      title: 'Notifications - NCERT LMS',
      userDoc: req.userDoc,
      notifications,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.render('notifications/list', {
      title: 'Notifications - NCERT LMS',
      userDoc: req.userDoc,
      notifications: [],
      error: 'Failed to load notifications.'
    });
  }
};

// GET /api/notifications - JSON API for navbar badge
exports.getNotificationsJson = async (req, res) => {
  try {
    const notifications = await notificationService.getNotificationsForUser(req.userDoc.uid, 50);
    res.json({ notifications });
  } catch (error) {
    console.error('Error fetching notifications JSON:', error);
    res.json({ notifications: [] });
  }
};

// POST /notifications/:notificationId/read - Mark one notification as read
exports.markRead = async (req, res) => {
  const { notificationId } = req.params;
  try {
    const success = await notificationService.markAsRead(notificationId, req.userDoc.uid);
    if (!success) {
      return res.status(403).json({ success: false, error: 'Unauthorized or not found' });
    }
    return res.json({ success: true });
  } catch (error) {
    console.error('Error marking notification read:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// POST /notifications/:notificationId/delete
exports.deleteNotification = async (req, res) => {
  const { notificationId } = req.params;
  try {
    const success = await notificationService.deleteNotification(notificationId, req.userDoc.uid);
    if (!success) {
      return res.status(403).json({ success: false, error: 'Unauthorized or not found' });
    }
    return res.json({ success: true });
  } catch (error) {
    console.error('Error deleting notification:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// POST /notifications/read-all - Mark all notifications as read
exports.markAllRead = async (req, res) => {
  try {
    await notificationService.markAllAsRead(req.userDoc.uid);
    res.redirect('/notifications?success=All+notifications+marked+as+read.');
  } catch (error) {
    console.error('Error marking all notifications read:', error);
    res.redirect('/notifications');
  }
};

// GET /admin/notifications - Admin announcement form
exports.getAdminNotifications = async (req, res) => {
  try {
    const snap = await db.collection('notifications')
      .where('broadcast', '==', true)
      .limit(20)
      .get();

    const announcements = snap.docs.map(d => d.data()).sort((a, b) => {
      const ta = a.createdAt?._seconds || new Date(a.createdAt || 0).getTime() / 1000;
      const tb = b.createdAt?._seconds || new Date(b.createdAt || 0).getTime() / 1000;
      return tb - ta;
    });

    res.render('notifications/admin', {
      title: 'Broadcast Announcements - NCERT LMS',
      userDoc: req.userDoc,
      announcements,
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Error loading admin notifications:', error);
    res.redirect('/admin/dashboard?error=Failed+to+load+announcements.');
  }
};

// POST /admin/notifications/broadcast - Send announcement to all
exports.postBroadcastAnnouncement = async (req, res) => {
  const { title, message, link } = req.body;

  if (!title || !message) {
    return res.redirect('/admin/notifications?error=Title+and+message+are+required.');
  }

  try {
    await notificationService.createNotification({
      title,
      message,
      link: link || null,
      type: 'announcement',
      broadcast: true
    });

    res.redirect('/admin/notifications?success=Announcement+sent+to+all+users.');
  } catch (error) {
    console.error('Error sending broadcast notification:', error);
    res.redirect('/admin/notifications?error=Failed+to+send+announcement.');
  }
};
