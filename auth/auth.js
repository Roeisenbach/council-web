// auth.js - simple client-side authentication
// Uses a modal login form, stores isLoggedIn flag in localStorage.
// Default credentials: username 'admin', password 'admin123'.
// Automatically shows login modal on protected pages if not logged in.

(function () {
  const defaultCred = { username: 'admin', password: 'admin123' };
  const storageKey = 'isLoggedIn';

  function isLoggedIn() {
    return localStorage.getItem(storageKey) === 'true';
  }

  function setLoggedIn(value) {
    localStorage.setItem(storageKey, value ? 'true' : 'false');
  }

  function createModal() {
    const modalOverlay = document.createElement('div');
    modalOverlay.id = 'auth-modal-overlay';
    modalOverlay.innerHTML = `
      <div id="auth-modal" class="auth-modal">
        <h2 class="auth-title">התחברות</h2>
        <form id="auth-form" class="auth-form">
          <label for="auth-username">שם משתמש</label>
          <input type="text" id="auth-username" required />
          <label for="auth-password">סיסמא</label>
          <input type="password" id="auth-password" required />
          <button type="submit" class="auth-submit">התחבר</button>
        </form>
        <p id="auth-error" class="auth-error" style="display:none;color:#ff4d4f;">שם משתמש או סיסמא אינם נכונים</p>
      </div>`;
    document.body.appendChild(modalOverlay);
    document.getElementById('auth-form').addEventListener('submit', handleLogin);
  }

  function handleLogin(e) {
    e.preventDefault();
    const user = document.getElementById('auth-username').value.trim();
    const pass = document.getElementById('auth-password').value;
    if (user === defaultCred.username && pass === defaultCred.password) {
      setLoggedIn(true);
      document.getElementById('auth-modal-overlay').remove();
      const protectedEl = document.getElementById('protected-content');
      if (protectedEl) protectedEl.style.display = '';
      const innerLink = document.getElementById('nav-inner-council');
      if (innerLink) innerLink.style.display = '';
    } else {
      const err = document.getElementById('auth-error');
      err.style.display = 'block';
    }
  }

  function protectPage() {
    const protectedEl = document.getElementById('protected-content');
    if (!isLoggedIn()) {
      if (protectedEl) protectedEl.style.display = 'none';
      createModal();
    } else {
      if (protectedEl) protectedEl.style.display = '';
    }
    const innerLink = document.getElementById('nav-inner-council');
    if (innerLink) innerLink.style.display = isLoggedIn() ? '' : 'none';
  }

  document.addEventListener('DOMContentLoaded', protectPage);
})();
