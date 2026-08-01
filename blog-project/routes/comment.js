const express = require('express');
const router = express.Router();
const { deleteComment } = require('../controllers/commentController');
const { protect } = require('../middleware/auth');

// A single comment is addressed by its own _id, not nested under a blog,
// since deleting it doesn't need the parent blog's id in the URL.
router.delete('/:id', protect, deleteComment);

module.exports = router;
