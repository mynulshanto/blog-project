// Handles profile.html: shows the logged-in user's info.
// Redirects to /login if not authenticated.

document.addEventListener('DOMContentLoaded', async () => {
  const root = document.getElementById('profileRoot');
  if (!root) return;

  try {
    const { user } = await apiRequest('/auth/me');
    root.innerHTML = `
      <h1>${escapeHTML(user.name)}</h1>
      <p class="helper-text">${escapeHTML(user.email)}</p>
      ${user.bio ? `<p>${escapeHTML(user.bio)}</p>` : '<p class="helper-text">No bio yet.</p>'}
    `;
  } catch (err) {
    window.location.href = '/login';
  }
});
