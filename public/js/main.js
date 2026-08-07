// NCERT LMS - Main JavaScript
// Handles: Global UI utilities (search, toast, sidebar, forms)
// NOTE: Theme is handled exclusively by /js/theme.js (loaded in <head>)

(function() {
  'use strict';

  // ─── SIDEBAR TOGGLE ───────────────────────────────────────────────────

  const searchForm = document.getElementById('globalSearchForm');
  const searchInput = document.getElementById('globalSearchInput');
  let searchTimer;
  
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        if (searchInput.value.trim().length >= 2) {
          searchForm?.submit();
        }
      }, 300);
    });
    
    // Save to recent searches
    searchForm?.addEventListener('submit', () => {
      const q = searchInput.value.trim();
      if (q) {
        const recent = JSON.parse(localStorage.getItem('lms-recent-searches') || '[]');
        const updated = [q, ...recent.filter(r => r !== q)].slice(0, 5);
        localStorage.setItem('lms-recent-searches', JSON.stringify(updated));
      }
    });
  }

  // Mobile sidebar toggle
  const sidebarToggle = document.getElementById('sidebarToggle');
  const sidebar = document.getElementById('lmsSidebar');
  const sidebarOverlay = document.getElementById('sidebarOverlay');
  
  if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener('click', () => {
      sidebar.classList.toggle('show');
      sidebarOverlay?.classList.toggle('show');
    });
    
    sidebarOverlay?.addEventListener('click', () => {
      sidebar.classList.remove('show');
      sidebarOverlay.classList.remove('show');
    });
  }

  // Toast notifications
  window.showToast = function(message, type = 'info') {
    const toastContainer = document.getElementById('toastContainer') || createToastContainer();
    const id = 'toast-' + Date.now();
    const colors = { success: 'bg-success', error: 'bg-danger', info: 'bg-info', warning: 'bg-warning' };
    const icons = { success: 'check-circle-fill', error: 'x-circle-fill', info: 'info-circle-fill', warning: 'exclamation-triangle-fill' };
    
    const html = `
      <div id="${id}" class="toast align-items-center text-white ${colors[type]} border-0" role="alert" aria-live="assertive">
        <div class="d-flex">
          <div class="toast-body">
            <i class="bi bi-${icons[type]} me-2"></i> ${message}
          </div>
          <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
        </div>
      </div>`;
    toastContainer.insertAdjacentHTML('beforeend', html);
    const toastEl = document.getElementById(id);
    const toast = new bootstrap.Toast(toastEl, { autohide: true, delay: 5000 });
    toast.show();
    toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
  };
  
  function createToastContainer() {
    const div = document.createElement('div');
    div.id = 'toastContainer';
    div.className = 'toast-container position-fixed top-0 end-0 p-3';
    div.style.zIndex = '9999';
    document.body.appendChild(div);
    return div;
  }

  // Socket.io notifications (if socket is connected)
  if (typeof io !== 'undefined' && window.LMS_USER_ID) {
    const socket = io();
    socket.emit('join', window.LMS_USER_ID);
    
    socket.on('notification', (data) => {
      // Update notification badge count
      const badge = document.getElementById('notifBadge');
      if (badge) {
        const current = parseInt(badge.textContent || '0');
        badge.textContent = current + 1;
        badge.style.display = 'inline';
      }
      // Show toast
      showToast(data.title || data.message, 'info');
    });
  }

  // Auto-dismiss alerts after 5 seconds
  document.querySelectorAll('.alert:not(.alert-permanent)').forEach(alert => {
    setTimeout(() => {
      const bsAlert = bootstrap.Alert.getOrCreateInstance(alert);
      bsAlert?.close();
    }, 5000);
  });

  // Confirm dialogs for delete actions
  document.querySelectorAll('[data-confirm]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      if (!confirm(btn.dataset.confirm || 'Are you sure?')) {
        e.preventDefault();
      }
    });
  });

  // Form loading states
  document.querySelectorAll('form[data-loading]').forEach(form => {
    form.addEventListener('submit', () => {
      const btn = form.querySelector('[type=submit]');
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>' + (btn.dataset.loadingText || 'Loading...');
      }
    });
  });

  // Copy to clipboard
  window.copyToClipboard = function(text) {
    navigator.clipboard.writeText(text).then(() => {
      showToast('Copied to clipboard!', 'success');
    });
  };

  // Initialize tooltips
  document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach(el => {
    new bootstrap.Tooltip(el);
  });

  // Animate elements on scroll
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('animate__animated', entry.target.dataset.animate || 'animate__fadeInUp');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  
  document.querySelectorAll('[data-animate]').forEach(el => observer.observe(el));

})();
