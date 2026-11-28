// [ClaimSense] Deps: none (Express middleware) | Purpose: Centralized error handler that formats safe HTTP error responses.
const logger = require('../utils/logger');

function errorHandler(err, req, res, _next) {
  const status = err.status || err.statusCode || 500;
  logger.error('Request error', {
    status,
    path: req.originalUrl,
    method: req.method,
    message: err.message
  });

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'File exceeds maximum allowed size of 10 MB' });
  }

  res.status(status).json({
    error: status >= 500 ? 'Internal server error' : err.message
  });
}

module.exports = { errorHandler };
