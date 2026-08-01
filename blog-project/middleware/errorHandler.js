// Central error handler. Any controller can call next(err) and it lands here,
// instead of every route repeating its own try/catch response logic.
function errorHandler(err, req, res, next) {
  console.error(err);

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(', ') });
  }

  // Duplicate key error (e.g. email already registered)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(409).json({ message: `${field} already in use.` });
  }

  res.status(err.status || 500).json({
    message: err.message || 'Something went wrong on the server.',
  });
}

// Wraps an async controller so thrown errors are passed to errorHandler
// instead of crashing the process or requiring try/catch everywhere.
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = { errorHandler, asyncHandler };
