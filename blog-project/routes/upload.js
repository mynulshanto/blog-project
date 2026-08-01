const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { protect } = require('../middleware/auth');

// POST /api/upload   (multipart/form-data, field name "image")
// Protected. Returns the public path to the uploaded file so the frontend
// can save it as blog.coverImage or user.avatar.
router.post('/', protect, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No image file provided.' });
  res.json({ path: `/uploads/${req.file.filename}` });
});

module.exports = router;
