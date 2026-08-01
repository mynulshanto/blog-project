const Comment = require('../models/Comment');
const Blog = require('../models/Blog');
const { asyncHandler } = require('../middleware/errorHandler');

// GET /api/blogs/:blogId/comments?page=1
// Public. Paginated list of comments for a blog, oldest first.
const getComments = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = 20;

  const [comments, total] = await Promise.all([
    Comment.find({ blog: req.params.blogId })
      .populate('author', 'name avatar')
      .sort({ createdAt: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Comment.countDocuments({ blog: req.params.blogId }),
  ]);

  res.json({ comments, page, totalPages: Math.ceil(total / limit) });
});

// POST /api/blogs/:blogId/comments
// Protected. Adds a comment and keeps Blog.commentCount in sync.
const addComment = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) {
    return res.status(400).json({ message: 'Comment text is required.' });
  }

  const blog = await Blog.findById(req.params.blogId);
  if (!blog) return res.status(404).json({ message: 'Blog post not found.' });

  const comment = await Comment.create({
    blog: blog._id,
    author: req.user._id,
    text: text.trim(),
  });

  blog.commentCount += 1;
  await blog.save();

  await comment.populate('author', 'name avatar');
  res.status(201).json({ comment });
});

// DELETE /api/comments/:id
// Protected. Only the comment's author (or admin) may delete it.
const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) return res.status(404).json({ message: 'Comment not found.' });

  if (String(comment.author) !== String(req.user._id) && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'You can only delete your own comments.' });
  }

  await comment.deleteOne();
  await Blog.findByIdAndUpdate(comment.blog, { $inc: { commentCount: -1 } });

  res.json({ message: 'Comment deleted.' });
});

module.exports = { getComments, addComment, deleteComment };
