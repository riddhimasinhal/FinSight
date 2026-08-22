// TOPIC: Middleware
// Centralized Express Error Handling Middleware

function errorHandler(err, req, res, next) {
  console.error('[EXPRESS ERROR HANDLER]', err.stack || err.message);

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  res.status(statusCode).json({
    error: message,
    timestamp: new Date(),
    path: req.originalUrl
  });
}

module.exports = errorHandler;
