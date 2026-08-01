// Renders the navbar's right-hand side depending on whether the visitor is
// logged in. Every page includes this script and calls initNavbar() on load.
async function initNavbar() {
  const slot = document.getElementById('navAuthSlot');
  if (!slot) return;

  try {
    const { user } = await apiRequest('/auth/me');
    slot.innerHTML = `
      <a href="/create">Write</a>
      <a href="/profile">${escapeHTML(user.name)}</a>
      <button class="btn btn-secondary" id="logoutBtn">Log out</button>
    `;
    document.getElementById('logoutBtn').addEventListener('click', async () => {
      await apiRequest('/auth/logout', { method: 'POST' });
      window.location.href = '/';
    });
  } catch (err) {
    // Not logged in
    slot.innerHTML = `
      <a href="/login">Log in</a>
      <a class="btn" href="/register">Sign up</a>
    `;
  }
}

document.addEventListener('DOMContentLoaded', initNavbar);
