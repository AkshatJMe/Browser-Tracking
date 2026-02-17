const cors = require('cors');

/**
 * Parse allowed domains from environment variable
 */
function getAllowedDomains() {
  const domainsEnv = process.env.ALLOWED_DOMAINS || '';
  
  if (!domainsEnv) {
    console.warn('ALLOWED_DOMAINS not set. CORS is open to all origins.');
    return ['*'];
  }
  
  return domainsEnv
    .split(',')
    .map(d => d.trim())
    .filter(d => d.length > 0);
}

/**
 * Configure CORS middleware for tracking API
 */
function createCorsMiddleware() {
  const allowedDomains = getAllowedDomains();
  
  const corsOptions = {
    origin: function (origin, callback) {
      // Allow requests with no origin (like mobile apps, Postman, curl requests)
      if (!origin) {
        return callback(null, true);
      }

      // Allow all origins if wildcard is set
      if (allowedDomains.includes('*')) {
        return callback(null, true);
      }

      // Check if origin is in allowed list
      if (allowedDomains.some(domain => {
        try {
          const originUrl = new URL(origin);
          const domainUrl = new URL(domain);
          return originUrl.hostname === domainUrl.hostname;
        } catch (e) {
          return origin === domain;
        }
      })) {
        return callback(null, true);
      }

      return callback(new Error('Not allowed by CORS'));
    },
    methods: ['POST', 'GET', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
    credentials: false,
    maxAge: 86400 // 24 hours
  };

  return cors(corsOptions);
}

module.exports = {
  createCorsMiddleware,
  getAllowedDomains
};
