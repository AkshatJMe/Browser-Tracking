const rateLimit = require('express-rate-limit');

/**
 * Create rate limiter for tracking endpoint
 * Limits per IP address
 */
function createTrackingLimiter() {
  const windowMs = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'); // 15 minutes
  const maxRequests = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100');

  return rateLimit({
    windowMs,
    max: maxRequests,
    message: 'Too many tracking requests from this IP, please try again later.',
    standardHeaders: false, // Don't return rate limit info in `RateLimit-*` headers
    skip: (req) => {
      // Skip rate limiting for health check
      return req.path === '/health';
    },
    keyGenerator: (req, res) => {
      // Use X-Forwarded-For if available (for proxies), otherwise use socket remoteAddress
      const forwarded = req.headers['x-forwarded-for'];
      const ip = forwarded ? forwarded.split(',')[0].trim() : req.socket.remoteAddress;
      return ip;
    }
  });
}

module.exports = {
  createTrackingLimiter
};
