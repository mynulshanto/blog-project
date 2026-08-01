require('dotenv').config();
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');

const connectDB = require('./config/db');
const { errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth');
const blogRoutes = require('./routes/blog');
const commentRoutes = require('./routes/comment');
const uploadRoutes = require('./routes/upload');

const app = express();

// --- Core middleware ---
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// --- Static files ---
app.use(express.static(path.join(__dirname, 'public'))); // css, client js, images
app.use('/uploads', express.static(path.join(__dirname, 'uploads'))); // uploaded cover images/avatars
app.use(express.static(path.join(__dirname, 'views'))); // serves index.html, login.html, etc. directly

// --- API routes ---
app.use('/api/auth', authRoutes);
app.use('/api/blogs', blogRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/upload', uploadRoutes);

// --- Page routes (serve the static HTML views) ---
// Since these are plain .html files (not a template engine), we just point
// clean URLs at the right file in /views.
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'views', 'index.html')));
app.get('/login', (req, res) => res.sendFile(path.join(__dirname, 'views', 'login.html')));
app.get('/register', (req, res) => res.sendFile(path.join(__dirname, 'views', 'register.html')));
app.get('/create', (req, res) => res.sendFile(path.join(__dirname, 'views', 'createBlog.html')));
app.get('/edit', (req, res) => res.sendFile(path.join(__dirname, 'views', 'editBlog.html')));
app.get('/profile', (req, res) => res.sendFile(path.join(__dirname, 'views', 'profile.html')));

// --- Error handler (must be last) ---
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
});
