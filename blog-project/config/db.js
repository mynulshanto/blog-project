const mongoose = require('mongoose');

// Connects to MongoDB using the URI from .env
// Called once from server.js when the app starts
async function connectDB() {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    process.exit(1); // stop the app if DB connection fails - nothing works without it
  }
}

module.exports = connectDB;
