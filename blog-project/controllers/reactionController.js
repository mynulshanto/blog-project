const Reaction = require('../models/Reaction');
const Blog = require('../models/Blog');
const { asyncHandler } = require('../middleware/errorHandler');

const VALID_TYPES = ['like', 'love', 'clap'];

// POST /api/blogs/:blogId/react   body: { type: "like" }
// Protected. Toggles a reaction: if the user already reacted with this type,
// it removes it (un-react); otherwise it adds it. Keeps Blog.reactionCounts
// in sync so listing pages don't need extra queries.
const toggleReaction = asyncHandler(async (req, res) => {
  const { type } = req.body;
  if (!VALID_TYPES.includes(type)) {
    return res.status(400).json({ message: `type must be one of: ${VALID_TYPES.join(', ')}` });
  }

  const blog = await Blog.findById(req.params.blogId);
  if (!blog) return res.status(404).json({ message: 'Blog post not found.' });

  const existing = await Reaction.findOne({ blog: blog._id, user: req.user._id, type });

  let reacted;
  if (existing) {
    await existing.deleteOne();
    blog.reactionCounts[type] = Math.max(0, blog.reactionCounts[type] - 1);
    reacted = false;
  } else {
    await Reaction.create({ blog: blog._id, user: req.user._id, type });
    blog.reactionCounts[type] += 1;
    reacted = true;
  }

  await blog.save();
  res.json({ reacted, reactionCounts: blog.reactionCounts });
});

// GET /api/blogs/:blogId/reactions/me
// Protected. Tells the frontend which reaction types the current user has
// already used on this post, so the UI can highlight active buttons.
const getMyReactions = asyncHandler(async (req, res) => {
  const reactions = await Reaction.find({ blog: req.params.blogId, user: req.user._id });
  res.json({ types: reactions.map((r) => r.type) });
});

module.exports = { toggleReaction, getMyReactions };
