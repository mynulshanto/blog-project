// Drives index.html. This one page handles two views:
//  - list view (default): recent blog posts
//  - detail view: when the URL has ?slug=some-post, shows the full post,
//    reactions, and comments
// Kept as one page since we're not using a frontend router/framework.

const root = document.getElementById('app');
const CATEGORIES = ['economics', 'philosophy', 'science', 'politics'];

document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const slug = params.get('slug');
  if (slug) renderBlogDetail(slug);
  else renderBlogList(params.get('category') || '');
});

function categoryFilterHTML(activeCategory) {
  const allTab = `<button class="cat-tab ${!activeCategory ? 'active' : ''}" data-category="">All</button>`;
  const tabs = CATEGORIES.map(
    (cat) =>
      `<button class="cat-tab ${activeCategory === cat ? 'active' : ''}" data-category="${cat}">${capitalize(cat)}</button>`
  ).join('');
  return `<div class="category-tabs">${allTab}${tabs}</div>`;
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

async function renderBlogList(activeCategory = '') {
  root.innerHTML = `${categoryFilterHTML(activeCategory)}<p class="helper-text">Loading posts…</p>`;
  attachCategoryTabHandlers(activeCategory);

  try {
    const query = activeCategory ? `?category=${encodeURIComponent(activeCategory)}` : '';
    const { blogs } = await apiRequest(`/blogs${query}`);

    const listHTML = blogs.length
      ? blogs.map(blogCardHTML).join('')
      : '<p class="helper-text">No posts in this category yet.</p>';

    root.innerHTML = `${categoryFilterHTML(activeCategory)}${listHTML}`;
    attachCategoryTabHandlers(activeCategory);
  } catch (err) {
    root.innerHTML = `${categoryFilterHTML(activeCategory)}<p class="error-msg">${escapeHTML(err.message)}</p>`;
    attachCategoryTabHandlers(activeCategory);
  }
}

function attachCategoryTabHandlers() {
  document.querySelectorAll('.cat-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const category = tab.dataset.category;
      const url = category ? `/?category=${encodeURIComponent(category)}` : '/';
      window.history.pushState({}, '', url);
      renderBlogList(category);
    });
  });
}

function blogCardHTML(blog) {
  return `
    <article class="blog-card">
      ${blog.coverImage ? `<img class="cover" src="${escapeHTML(blog.coverImage)}" alt="">` : ''}
      <span class="category-badge">${escapeHTML(blog.category)}</span>
      <h2><a href="/?slug=${encodeURIComponent(blog.slug)}">${escapeHTML(blog.title)}</a></h2>
      <div class="meta">By ${escapeHTML(blog.author?.name || 'Unknown')} · ${formatDate(blog.createdAt)} · ${blog.commentCount} comments</div>
      ${blog.aiSummary ? `<div class="ai-summary"><strong>AI summary:</strong> ${escapeHTML(blog.aiSummary)}</div>` : ''}
    </article>
  `;
}

async function renderBlogDetail(slug) {
  root.innerHTML = '<p class="helper-text">Loading post…</p>';
  try {
    const { blog } = await apiRequest(`/blogs/${encodeURIComponent(slug)}`);

    root.innerHTML = `
      <a href="/">&larr; Back to all posts</a>
      <div class="post-layout">
        <article class="post-main">
          ${blog.coverImage ? `<img class="cover" src="${escapeHTML(blog.coverImage)}" alt="">` : ''}
          <span class="category-badge">${escapeHTML(blog.category)}</span>
          <h1>${escapeHTML(blog.title)}</h1>
          <div class="meta">By ${escapeHTML(blog.author?.name || 'Unknown')} · ${formatDate(blog.createdAt)}</div>
          <div id="postOwnerControls"></div>

          <div class="blog-content">${escapeHTML(blog.content).replace(/\n/g, '<br>')}</div>

          <div class="reactions" id="reactions">
            ${reactionButtonHTML('like', '👍 Like', blog.reactionCounts.like)}
            ${reactionButtonHTML('love', '❤️ Love', blog.reactionCounts.love)}
            ${reactionButtonHTML('clap', '👏 Clap', blog.reactionCounts.clap)}
          </div>

          <h3>Comments (${blog.commentCount})</h3>
          <form id="commentForm">
            <textarea id="commentText" placeholder="Add a comment…" rows="3" required></textarea>
            <button class="btn" type="submit">Post comment</button>
            <div class="error-msg" id="commentError"></div>
          </form>
          <div id="commentsList"><p class="helper-text">Loading comments…</p></div>
        </article>

        <aside class="post-sidebar">
          <div class="sidebar-box" id="summaryBox">
            <h3>AI Summary</h3>
            <button class="btn btn-secondary" id="toggleSummaryBtn">Show AI summary</button>
            <div id="aiSummaryContent" class="ai-summary-content" style="display:none;">
              <p id="aiSummaryText"></p>
            </div>
            <div id="summaryOwnerControls"></div>
          </div>
        </aside>
      </div>
    `;

    setupReactions(blog._id);
    setupComments(blog._id);
    loadComments(blog._id);
    setupSummarySidebar(blog);
    setupOwnerControls(blog);
  } catch (err) {
    root.innerHTML = `<p class="error-msg">${escapeHTML(err.message)}</p> <a href="/">&larr; Back</a>`;
  }
}

function reactionButtonHTML(type, label, count) {
  return `<button class="reaction-btn" data-type="${type}">${label} <span id="count-${type}">${count}</span></button>`;
}

// Shows "Edit post" and "Delete post" buttons, but only to the post's author.
// Delete asks for confirmation since it can't be undone.
async function setupOwnerControls(blog) {
  const controls = document.getElementById('postOwnerControls');
  try {
    const { user } = await apiRequest('/auth/me');
    if (String(user.id) !== String(blog.author?._id)) return; // not the author, show nothing

    controls.innerHTML = `
      <div class="owner-actions">
        <a class="btn btn-secondary" href="/edit?slug=${encodeURIComponent(blog.slug)}">Edit post</a>
        <button class="btn btn-danger" id="deletePostBtn">Delete post</button>
      </div>
      <span class="error-msg" id="deleteError"></span>
    `;

    document.getElementById('deletePostBtn').addEventListener('click', async () => {
      const confirmed = confirm('Delete this post permanently? This cannot be undone.');
      if (!confirmed) return;

      const btn = document.getElementById('deletePostBtn');
      const errorEl = document.getElementById('deleteError');
      btn.disabled = true;
      btn.textContent = 'Deleting…';

      try {
        await apiRequest(`/blogs/${blog._id}`, { method: 'DELETE' });
        window.location.href = '/';
      } catch (err) {
        errorEl.textContent = err.message;
        btn.disabled = false;
        btn.textContent = 'Delete post';
      }
    });
  } catch (err) {
    // not logged in - no controls shown
  }
}

// Drives the "AI Summary" sidebar box. The summary is hidden by default and
// revealed only when the reader clicks "Show AI summary" - clicking again
// ("Hide AI summary") collapses it. The post's author additionally gets a
// Generate/Regenerate control here, separate from the toggle itself.
async function setupSummarySidebar(blog) {
  const toggleBtn = document.getElementById('toggleSummaryBtn');
  const contentEl = document.getElementById('aiSummaryContent');
  const textEl = document.getElementById('aiSummaryText');
  const ownerControlsEl = document.getElementById('summaryOwnerControls');

  let summary = blog.aiSummary || '';
  let visible = false;
  let isAuthor = false;

  try {
    const { user } = await apiRequest('/auth/me');
    isAuthor = String(user.id) === String(blog.author?._id);
  } catch (err) {
    // not logged in - isAuthor stays false
  }

  if (summary) {
    textEl.textContent = summary;
  } else {
    toggleBtn.textContent = isAuthor ? 'No summary yet - generate one below' : 'No summary available yet';
    toggleBtn.disabled = true;
  }

  if (isAuthor) {
    ownerControlsEl.innerHTML = `
      <button class="btn btn-secondary btn-small" id="regenSummaryBtn">
        ${summary ? 'Regenerate summary' : 'Generate summary'}
      </button>
      <div class="error-msg" id="summaryError"></div>
    `;

    document.getElementById('regenSummaryBtn').addEventListener('click', async (e) => {
      const btn = e.target;
      const errorEl = document.getElementById('summaryError');
      btn.disabled = true;
      btn.textContent = 'Generating…';
      errorEl.textContent = '';

      try {
        const result = await apiRequest(`/blogs/${blog._id}/summary`, { method: 'POST' });
        summary = result.aiSummary;
        textEl.textContent = summary;
        contentEl.style.display = 'block';
        visible = true;
        toggleBtn.disabled = false;
        toggleBtn.textContent = 'Hide AI summary';
      } catch (err) {
        errorEl.textContent = err.message;
      } finally {
        btn.disabled = false;
        btn.textContent = summary ? 'Regenerate summary' : 'Generate summary';
      }
    });
  }

  toggleBtn.addEventListener('click', () => {
    if (!summary) return; // no-summary case is already disabled for non-authors
    visible = !visible;
    contentEl.style.display = visible ? 'block' : 'none';
    toggleBtn.textContent = visible ? 'Hide AI summary' : 'Show AI summary';
  });
}

async function setupReactions(blogId) {
  // Mark which reactions the current user already made (requires login;
  // silently skip if not logged in - buttons just won't show as "active")
  try {
    const { types } = await apiRequest(`/blogs/${blogId}/reactions/me`);
    types.forEach((type) => {
      document.querySelector(`.reaction-btn[data-type="${type}"]`)?.classList.add('active');
    });
  } catch (err) {
    // not logged in - fine, buttons stay inactive until they log in
  }

  document.querySelectorAll('.reaction-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const type = btn.dataset.type;
      try {
        const { reacted, reactionCounts } = await apiRequest(`/blogs/${blogId}/react`, {
          method: 'POST',
          body: { type },
        });
        btn.classList.toggle('active', reacted);
        document.getElementById(`count-${type}`).textContent = reactionCounts[type];
      } catch (err) {
        alert(err.message.includes('authenticated') ? 'Please log in to react to posts.' : err.message);
      }
    });
  });
}

function setupComments(blogId) {
  const form = document.getElementById('commentForm');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorEl = document.getElementById('commentError');
    errorEl.textContent = '';
    const textarea = document.getElementById('commentText');

    try {
      await apiRequest(`/blogs/${blogId}/comments`, { method: 'POST', body: { text: textarea.value } });
      textarea.value = '';
      loadComments(blogId);
    } catch (err) {
      errorEl.textContent = err.message.includes('authenticated')
        ? 'Please log in to comment.'
        : err.message;
    }
  });
}

async function loadComments(blogId) {
  const list = document.getElementById('commentsList');
  try {
    const { comments } = await apiRequest(`/blogs/${blogId}/comments`);
    list.innerHTML = comments.length
      ? comments.map(
          (c) => `
        <div class="comment">
          <div class="meta">${escapeHTML(c.author?.name || 'Unknown')} · ${formatDate(c.createdAt)}</div>
          <div>${escapeHTML(c.text)}</div>
        </div>`
        ).join('')
      : '<p class="helper-text">No comments yet.</p>';
  } catch (err) {
    list.innerHTML = `<p class="error-msg">${escapeHTML(err.message)}</p>`;
  }
}
