const mongoose = require('mongoose');

// One document per (blog, user, type) combination.
// This makes "did this user already like this post" a simple indexed lookup,
// and toggling a reaction is a single insert/delete rather than array surgery.
const reactionSchema = new mongoose.Schema(
  {
    blog: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Blog',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['like', 'love', 'clap'],
      required: true,
    },
  },
  { timestamps: true }
);

// Prevent the same user reacting with the same type twice on the same blog
reactionSchema.index({ blog: 1, user: 1, type: 1 }, { unique: true });

module.exports = mongoose.model('Reaction', reactionSchema);
