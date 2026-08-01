// Handles both login.html and register.html - each page's form has a
// matching id, so this file checks which one is present.

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errorEl = document.getElementById('errorMsg');
      errorEl.textContent = '';

      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;

      try {
        await apiRequest('/auth/login', { method: 'POST', body: { email, password } });
        window.location.href = '/';
      } catch (err) {
        errorEl.textContent = err.message;
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errorEl = document.getElementById('errorMsg');
      errorEl.textContent = '';

      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;

      if (password.length < 6) {
        errorEl.textContent = 'Password must be at least 6 characters.';
        return;
      }

      try {
        await apiRequest('/auth/register', { method: 'POST', body: { name, email, password } });
        window.location.href = '/';
      } catch (err) {
        errorEl.textContent = err.message;
      }
    });
  }
});
