const express = require('express');
const router = express.Router();

const {
  getBlogs,
  getBlogBySlug,
  createBlog,
  updateBlog,
  deleteBlog,
  refreshSummary,
} = require('../controllers/blogController');
const { getComments, addComment } = require('../controllers/commentController');
const { toggleReaction, getMyReactions } = require('../controllers/reactionController');
const { protect } = require('../middleware/auth');

// --- Blog posts ---
router.get('/', getBlogs);
router.get('/:slug', getBlogBySlug);
router.post('/', protect, createBlog);
router.put('/:id', protect, updateBlog);
router.delete('/:id', protect, deleteBlog);
router.post('/:id/summary', protect, refreshSummary);

// --- Comments (nested, use the blog's Mongo _id, not the slug) ---
router.get('/:blogId/comments', getComments);
router.post('/:blogId/comments', protect, addComment);

// --- Reactions ---
router.post('/:blogId/react', protect, toggleReaction);
router.get('/:blogId/reactions/me', protect, getMyReactions);

module.exports = router;
