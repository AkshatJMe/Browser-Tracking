const { v4: uuidv4 } = require('uuid');

/**
 * Generate a UUID v4 event ID
 */
function generateEventId() {
  return uuidv4();
}

/**
 * Get timestamp in ISO format
 */
function getTimestamp() {
  return new Date().toISOString();
}

/**
 * Extract client IP from request
 * Handles proxies and load balancers
 */
function getClientIP(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.headers['x-real-ip'] || req.socket.remoteAddress || '';
}

/**
 * Anonymize IP address (keep first 3 octets for IPv4)
 */
function anonymizeIP(ip) {
  if (!ip) return '';
  
  // IPv4
  if (ip.includes('.')) {
    const parts = ip.split('.');
    return `${parts[0]}.${parts[1]}.${parts[2]}.0`;
  }
  
  // IPv6 - keep first 64 bits
  if (ip.includes(':')) {
    const parts = ip.split(':');
    return parts.slice(0, 4).join(':') + ':0:0:0:0';
  }
  
  return ip;
}

/**
 * Validate and sanitize event payload
 */
function validateEventPayload(payload) {
  const errors = [];

  if (!payload.userId || typeof payload.userId !== 'string') {
    errors.push('userId is required and must be a string');
  }

  if (!payload.sessionId || typeof payload.sessionId !== 'string') {
    errors.push('sessionId is required and must be a string');
  }

  if (!payload.eventType || typeof payload.eventType !== 'string') {
    errors.push('eventType is required and must be a string');
  }

  if (!payload.pageURL || typeof payload.pageURL !== 'string') {
    errors.push('pageURL is required and must be a string');
  }

  // Validate URL format
  try {
    new URL(payload.pageURL);
  } catch (e) {
    errors.push('pageURL must be a valid URL');
  }

  // Optional fields validation
  if (payload.scrollDepth !== undefined && typeof payload.scrollDepth !== 'number') {
    errors.push('scrollDepth must be a number');
  }

  if (payload.timeOnPage !== undefined && typeof payload.timeOnPage !== 'number') {
    errors.push('timeOnPage must be a number');
  }

  if (payload.referrer !== undefined && payload.referrer !== null && typeof payload.referrer !== 'string') {
    errors.push('referrer must be a string or null');
  }

  if (payload.screenResolution !== undefined && typeof payload.screenResolution !== 'string') {
    errors.push('screenResolution must be a string');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Sanitize string input to prevent XSS
 */
function sanitizeString(str) {
  if (typeof str !== 'string') return str;
  
  // Remove potentially dangerous characters but keep URLs valid
  return str
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .substring(0, 2000); // Limit length
}

/**
 * Build event object from request
 */
function buildEventObject(req, payload, ipAnonymized) {
  const clientIP = getClientIP(req);
  
  return {
    eventId: generateEventId(),
    timestamp: getTimestamp(),
    userId: sanitizeString(payload.userId),
    sessionId: sanitizeString(payload.sessionId),
    eventType: sanitizeString(payload.eventType),
    pageURL: sanitizeString(payload.pageURL),
    referrer: payload.referrer ? sanitizeString(payload.referrer) : null,
    timeOnPage: payload.timeOnPage || null,
    scrollDepth: payload.scrollDepth || null,
    screenResolution: payload.screenResolution ? sanitizeString(payload.screenResolution) : null,
    userAgent: sanitizeString(req.headers['user-agent'] || ''),
    ipAddress: ipAnonymized ? anonymizeIP(clientIP) : clientIP,
    domain: sanitizeString(payload.domain || new URL(payload.pageURL).hostname)
  };
}

/**
 * Check if domain is allowed
 */
function isAllowedDomain(domain, allowedDomains) {
  if (!allowedDomains || allowedDomains.length === 0) return true;
  
  return allowedDomains.some(allowed => {
    try {
      const allowedUrl = new URL(allowed);
      const incomingUrl = new URL(`https://${domain}`);
      return allowedUrl.hostname === incomingUrl.hostname;
    } catch (e) {
      return allowed === domain;
    }
  });
}

module.exports = {
  generateEventId,
  getTimestamp,
  getClientIP,
  anonymizeIP,
  validateEventPayload,
  sanitizeString,
  buildEventObject,
  isAllowedDomain
};
