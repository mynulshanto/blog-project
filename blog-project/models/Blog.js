const mongoose = require('mongoose');
const slugify = require('slugify');

const blogSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: 150,
    },
    slug: {
      type: String,
      unique: true,
    },
    content: {
      type: String,
      required: [true, 'Content is required'],
    },
    coverImage: {
      type: String,
      default: '', // path under /uploads
    },
    tags: {
      type: [String],
      default: [],
    },
    category: {
      type: String,
      enum: ['economics', 'philosophy', 'science', 'politics'],
      required: [true, 'Category is required'],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Cached AI-generated summary so we don't call the AI API on every page view.
    // Generated once on publish, or refreshed manually via POST /api/blogs/:id/summary
    aiSummary: {
      type: String,
      default: '',
    },
    // Counters kept in sync via Reaction/Comment controllers, so listing pages
    // don't need extra queries just to show numbers.
    commentCount: {
      type: Number,
      default: 0,
    },
    reactionCounts: {
      like: { type: Number, default: 0 },
      love: { type: Number, default: 0 },
      clap: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

// Auto-generate a URL-friendly slug from the title before saving.
// Appends a short random suffix to avoid collisions between similar titles.
blogSchema.pre('validate', function (next) {
  if (this.isModified('title') || !this.slug) {
    this.slug = `${slugify(this.title, { lower: true, strict: true })}-${Math.random()
      .toString(36)
      .slice(2, 7)}`;
  }
  next();
});

module.exports = mongoose.model('Blog', blogSchema);
