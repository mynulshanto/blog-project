// Small wrapper around fetch() so every page doesn't repeat the same
// boilerplate (JSON headers, credentials for the auth cookie, error parsing).
async function apiRequest(path, { method = 'GET', body, isForm = false } = {}) {
  const options = {
    method,
    credentials: 'include', // send the httpOnly auth cookie with every request
  };

  if (body) {
    if (isForm) {
      options.body = body; // FormData - browser sets the correct content-type
    } else {
      options.headers = { 'Content-Type': 'application/json' };
      options.body = JSON.stringify(body);
    }
  }

  const res = await fetch(`/api${path}`, options);
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.message || 'Something went wrong. Please try again.');
  }
  return data;
}

// Formats an ISO date string as something readable, e.g. "Jul 26, 2026"
function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// Basic HTML-escaping for any user-generated text we insert with innerHTML,
// to avoid stored XSS from blog titles, comments, names, etc.
function escapeHTML(str = '') {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
