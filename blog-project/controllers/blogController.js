const Blog = require('../models/Blog');
const { asyncHandler } = require('../middleware/errorHandler');
const { generateSummary } = require('../services/aiSummary');

const CATEGORIES = ['economics', 'philosophy', 'science', 'politics'];

// GET /api/blogs?page=1&limit=10&tag=nodejs&category=science
// Public. Lists blogs, newest first, with pagination. Optionally filtered
// by tag and/or by one of the four fixed categories.
const getBlogs = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;

  const filter = {};
  if (req.query.tag) filter.tags = req.query.tag;
  if (req.query.category) {
    if (!CATEGORIES.includes(req.query.category)) {
      return res.status(400).json({ message: `category must be one of: ${CATEGORIES.join(', ')}` });
    }
    filter.category = req.query.category;
  }

  const [blogs, total] = await Promise.all([
    Blog.find(filter)
      .populate('author', 'name avatar')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Blog.countDocuments(filter),
  ]);

  res.json({
    blogs,
    page,
    totalPages: Math.ceil(total / limit),
    totalBlogs: total,
  });
});

// GET /api/blogs/:slug
// Public. Fetch a single blog post by its slug.
const getBlogBySlug = asyncHandler(async (req, res) => {
  const blog = await Blog.findOne({ slug: req.params.slug }).populate('author', 'name avatar bio');
  if (!blog) {
    return res.status(404).json({ message: 'Blog post not found.' });
  }
  res.json({ blog });
});

// POST /api/blogs
// Protected. Creates a new blog post, then generates the AI summary immediately.
const createBlog = asyncHandler(async (req, res) => {
  const { title, content, tags, coverImage, category } = req.body;

  if (!title || !content) {
    return res.status(400).json({ message: 'Title and content are required.' });
  }

  if (!category || !CATEGORIES.includes(category)) {
    return res.status(400).json({ message: `category is required and must be one of: ${CATEGORIES.join(', ')}` });
  }

  const blog = await Blog.create({
    title,
    content,
    category,
    tags: Array.isArray(tags) ? tags : (tags || '').split(',').map((t) => t.trim()).filter(Boolean),
    coverImage: coverImage || '',
    author: req.user._id,
  });

  // Generate the AI summary once at creation time so readers never wait for it.
  // If this fails (e.g. AI API down), we still return the created post -
  // the summary can be regenerated later via the dedicated endpoint.
  try {
    blog.aiSummary = await generateSummary(blog.title, blog.content);
    await blog.save();
  } catch (err) {
    console.error('AI summary generation failed on create:', err.message);
  }

  res.status(201).json({ blog });
});

// PUT /api/blogs/:id
// Protected. Only the original author (or an admin) may edit.
const updateBlog = asyncHandler(async (req, res) => {
  const blog = await Blog.findById(req.params.id);
  if (!blog) return res.status(404).json({ message: 'Blog post not found.' });

  if (String(blog.author) !== String(req.user._id) && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'You can only edit your own posts.' });
  }

  const { title, content, tags, coverImage, category } = req.body;
  if (title) blog.title = title;
  if (content) blog.content = content;
  if (tags) blog.tags = Array.isArray(tags) ? tags : tags.split(',').map((t) => t.trim());
  if (coverImage) blog.coverImage = coverImage;
  if (category) {
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ message: `category must be one of: ${CATEGORIES.join(', ')}` });
    }
    blog.category = category;
  }

  await blog.save();
  res.json({ blog });
});

// DELETE /api/blogs/:id
// Protected. Only the original author (or an admin) may delete.
const deleteBlog = asyncHandler(async (req, res) => {
  const blog = await Blog.findById(req.params.id);
  if (!blog) return res.status(404).json({ message: 'Blog post not found.' });

  if (String(blog.author) !== String(req.user._id) && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'You can only delete your own posts.' });
  }

  await blog.deleteOne();
  res.json({ message: 'Blog post deleted.' });
});

// POST /api/blogs/:id/summary
// Protected. Manually (re)generates the AI summary, e.g. after a big edit.
const refreshSummary = asyncHandler(async (req, res) => {
  const blog = await Blog.findById(req.params.id);
  if (!blog) return res.status(404).json({ message: 'Blog post not found.' });

  if (String(blog.author) !== String(req.user._id) && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'You can only refresh the summary on your own posts.' });
  }

  blog.aiSummary = await generateSummary(blog.title, blog.content);
  await blog.save();

  res.json({ aiSummary: blog.aiSummary });
});

module.exports = { getBlogs, getBlogBySlug, createBlog, updateBlog, deleteBlog, refreshSummary };
