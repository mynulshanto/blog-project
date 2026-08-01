// Handles createBlog.html: optional cover image upload, then creates the
// post. The backend generates the AI summary automatically on creation.

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('createBlogForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorEl = document.getElementById('errorMsg');
    const submitBtn = form.querySelector('button[type="submit"]');
    errorEl.textContent = '';
    submitBtn.disabled = true;
    submitBtn.textContent = 'Publishing…';

    try {
      const title = document.getElementById('title').value.trim();
      const category = document.getElementById('category').value;
      const content = document.getElementById('content').value.trim();
      const tags = document.getElementById('tags').value.trim();
      const imageFile = document.getElementById('coverImage').files[0];

      if (!category) {
        errorEl.textContent = 'Please choose a category.';
        submitBtn.disabled = false;
        submitBtn.textContent = 'Publish';
        return;
      }

      let coverImage = '';
      if (imageFile) {
        const formData = new FormData();
        formData.append('image', imageFile);
        const uploadResult = await apiRequest('/upload', { method: 'POST', body: formData, isForm: true });
        coverImage = uploadResult.path;
      }

      const { blog } = await apiRequest('/blogs', {
        method: 'POST',
        body: { title, content, tags, coverImage, category },
      });

      window.location.href = `/?slug=${encodeURIComponent(blog.slug)}`;
    } catch (err) {
      errorEl.textContent = err.message;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Publish';
    }
  });
});
