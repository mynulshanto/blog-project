// Handles editBlog.html. Expects ?slug=some-post in the URL. Loads the
// post's current data to prefill the form, then submits changes via
// PUT /api/blogs/:id. The backend already rejects this if the logged-in
// user isn't the post's author, so this is a convenience UI, not the
// security boundary.

document.addEventListener('DOMContentLoaded', async () => {
  const form = document.getElementById('editBlogForm');
  if (!form) return;

  const errorEl = document.getElementById('errorMsg');
  const slug = new URLSearchParams(window.location.search).get('slug');

  if (!slug) {
    errorEl.textContent = 'No post specified to edit.';
    form.style.display = 'none';
    return;
  }

  let blogId = null;
  let existingCoverImage = '';

  // Load the existing post and prefill the form
  try {
    const { blog } = await apiRequest(`/blogs/${encodeURIComponent(slug)}`);
    blogId = blog._id;
    existingCoverImage = blog.coverImage || '';

    document.getElementById('title').value = blog.title;
    document.getElementById('category').value = blog.category;
    document.getElementById('tags').value = (blog.tags || []).join(', ');
    document.getElementById('content').value = blog.content;

    if (existingCoverImage) {
      document.getElementById('currentCoverPreview').innerHTML =
        `Current cover: <img src="${existingCoverImage}" alt="" style="max-width:160px;border-radius:8px;vertical-align:middle;margin-left:8px;">`;
    }
  } catch (err) {
    errorEl.textContent = `Could not load post: ${err.message}`;
    form.style.display = 'none';
    return;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = form.querySelector('button[type="submit"]');
    errorEl.textContent = '';
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving…';

    try {
      const title = document.getElementById('title').value.trim();
      const category = document.getElementById('category').value;
      const content = document.getElementById('content').value.trim();
      const tags = document.getElementById('tags').value.trim();
      const imageFile = document.getElementById('coverImage').files[0];

      let coverImage = existingCoverImage;
      if (imageFile) {
        const formData = new FormData();
        formData.append('image', imageFile);
        const uploadResult = await apiRequest('/upload', { method: 'POST', body: formData, isForm: true });
        coverImage = uploadResult.path;
      }

      const { blog } = await apiRequest(`/blogs/${blogId}`, {
        method: 'PUT',
        body: { title, content, tags, coverImage, category },
      });

      window.location.href = `/?slug=${encodeURIComponent(blog.slug)}`;
    } catch (err) {
      errorEl.textContent = err.message;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Save changes';
    }
  });
});
