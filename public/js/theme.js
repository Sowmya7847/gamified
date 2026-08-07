/**
 * NCERT LMS — Canonical Theme System
 * Controls light/dark mode via data-theme attribute.
 * Persists preference in localStorage.
 */
(function () {
  'use strict';

  // On first load, apply saved theme immediately (prevents FOUC)
  const saved = localStorage.getItem('theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const initial = saved || (prefersDark ? 'dark' : 'light');

  document.documentElement.setAttribute('data-theme', initial);
  document.documentElement.setAttribute('data-bs-theme', initial);

  /**
   * Toggle between light and dark mode.
   * Called by onclick="toggleTheme()" in navbar.
   */
  window.toggleTheme = function () {
    const html = document.documentElement;
    const current = html.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';

    html.setAttribute('data-theme', next);
    html.setAttribute('data-bs-theme', next);
    localStorage.setItem('theme', next);

    // Update the toggle button icon
    updateThemeIcon(next);
  };

  /**
   * Update the theme toggle icon in the navbar.
   */
  function updateThemeIcon(theme) {
    const btn = document.getElementById('themeToggleBtn');
    if (!btn) return;
    const icon = btn.querySelector('i[data-lucide]');
    if (!icon) return;

    if (theme === 'dark') {
      icon.setAttribute('data-lucide', 'moon');
    } else {
      icon.setAttribute('data-lucide', 'sun');
    }

    // Re-render the lucide icon
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  // Set correct icon once DOM is ready
  document.addEventListener('DOMContentLoaded', function () {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    updateThemeIcon(current);
  });
})();
