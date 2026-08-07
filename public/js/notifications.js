/**
 * NCERT LMS — Notification System (Frontend)
 * Fetches unread notification count from /api/notifications/count
 * and updates the navbar badge.
 */
(function () {
  'use strict';

  async function loadNotifications() {
    try {
      const res = await fetch('/api/notifications', {
        method: 'GET',
        headers: { 'Accept': 'application/json' }
      });

      if (!res.ok) return; // user not logged in or error — silently fail

      const data = await res.json();
      const notifications = data.notifications || [];

      // Update badge count
      const countEl = document.getElementById('notificationCount');
      if (countEl) {
        const unread = notifications.filter(n => !n.read).length;
        if (unread > 0) {
          countEl.textContent = unread > 99 ? '99+' : unread;
          countEl.style.display = 'inline-flex';
        } else {
          countEl.style.display = 'none';
        }
      }
    } catch (err) {
      // Network error — silently ignore, don't break the page
      console.warn('Notification fetch failed:', err.message);
    }
  }

  // Run on DOM ready
  document.addEventListener('DOMContentLoaded', function () {
    loadNotifications();
    // Refresh every 60 seconds
    setInterval(loadNotifications, 60000);
  });

  // Expose globally in case other code needs to trigger a refresh
  window.loadNotifications = loadNotifications;
})();
