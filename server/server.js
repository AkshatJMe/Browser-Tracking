require('dotenv').config();

const express = require('express');
const path = require('path');
const Logger = require('./utils/logger');
const { createCorsMiddleware } = require('./middleware/corsConfig');
const { createTrackingLimiter } = require('./middleware/rateLimiter');
const {
  validateEventPayload,
  buildEventObject,
  isAllowedDomain
} = require('./utils/helpers');

const app = express();
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Initialize logger
const logFilePath = process.env.LOG_FILE_PATH || 'server/logs/events.json';
const logger = new Logger(logFilePath);

// Middleware
app.use(express.json({ limit: '10kb' })); // Limit payload size
app.use(createCorsMiddleware());
app.use(createTrackingLimiter());

// Serve static files (tracker.js and examples)
app.use(express.static(path.join(__dirname, '../public')));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

/**
 * POST /track
 * Receive and log tracking events
 */
app.post('/track', (req, res) => {
  try {
    const payload = req.body;

    // Validate payload
    const validation = validateEventPayload(payload);
    if (!validation.isValid) {
      return res.status(400).json({
        error: 'Invalid payload',
        details: validation.errors
      });
    }

    // Check if domain is allowed
    const domain = payload.domain || new URL(payload.pageURL).hostname;
    if (!isAllowedDomain(domain, process.env.ALLOWED_DOMAINS?.split(',').map(d => d.trim()))) {
      return res.status(403).json({
        error: 'Domain not allowed'
      });
    }

    // Anonymize IP if configured
    const ipAnonymized = process.env.ANONYMIZE_IP === 'true';

    // Build event object
    const event = buildEventObject(req, payload, ipAnonymized);

    // Log event
    logger.append(event);

    // Debug logging
    if (process.env.ENABLE_DEBUG === 'true') {
      console.log('[TRACK]', {
        eventId: event.eventId,
        eventType: event.eventType,
        userId: event.userId,
        timestamp: event.timestamp
      });
    }

    // Respond with success
    res.status(202).json({
      success: true,
      eventId: event.eventId,
      message: 'Event recorded'
    });
  } catch (error) {
    console.error('[ERROR] Tracking endpoint:', error);
    res.status(500).json({
      error: 'Failed to record event'
    });
  }
});

/**
 * GET /events
 * Retrieve logged events (with optional filtering)
 * Query params: userId, eventType, startDate, endDate, limit
 */
app.get('/events', (req, res) => {
  try {
    const filters = {
      userId: req.query.userId,
      eventType: req.query.eventType,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
      limit: req.query.limit ? parseInt(req.query.limit) : 100
    };

    const events = logger.getEvents(filters);

    res.json({
      count: events.length,
      events
    });
  } catch (error) {
    console.error('[ERROR] Fetching events:', error);
    res.status(500).json({
      error: 'Failed to retrieve events'
    });
  }
});

/**
 * GET /stats
 * Get basic analytics stats
 */
app.get('/stats', (req, res) => {
  try {
    const events = logger.getEvents({ limit: Infinity });

    const stats = {
      totalEvents: events.length,
      uniqueUsers: new Set(events.map(e => e.userId)).size,
      uniqueSessions: new Set(events.map(e => e.sessionId)).size,
      eventTypes: [...new Set(events.map(e => e.eventType))],
      topPages: {},
      avgTimeOnPage: 0,
      avgScrollDepth: 0,
      lastEvent: events[events.length - 1] || null
    };

    // Calculate top pages
    events.forEach(e => {
      if (e.pageURL) {
        stats.topPages[e.pageURL] = (stats.topPages[e.pageURL] || 0) + 1;
      }
    });

    // Sort top pages
    stats.topPages = Object.entries(stats.topPages)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .reduce((obj, [key, val]) => ({ ...obj, [key]: val }), {});

    // Calculate average time on page
    const timeOnPageEvents = events.filter(e => e.timeOnPage);
    if (timeOnPageEvents.length > 0) {
      stats.avgTimeOnPage = Math.round(
        timeOnPageEvents.reduce((sum, e) => sum + e.timeOnPage, 0) / timeOnPageEvents.length
      );
    }

    // Calculate average scroll depth
    const scrollEvents = events.filter(e => e.scrollDepth !== null);
    if (scrollEvents.length > 0) {
      stats.avgScrollDepth = Math.round(
        scrollEvents.reduce((sum, e) => sum + e.scrollDepth, 0) / scrollEvents.length
      );
    }

    res.json(stats);
  } catch (error) {
    console.error('[ERROR] Calculating stats:', error);
    res.status(500).json({
      error: 'Failed to calculate stats'
    });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found'
  });
});

// Error handler
app.use((error, req, res, next) => {
  console.error('[ERROR]', error);
  res.status(500).json({
    error: 'Internal server error'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║  Custom Web Analytics Server                              ║
║  Environment: ${NODE_ENV.padEnd(51)}║
║  Port: ${PORT.toString().padEnd(55)}║
║  Log file: ${logFilePath.padEnd(53)}║
╚═══════════════════════════════════════════════════════════╝

📊 Analytics API available at:
   - POST http://localhost:${PORT}/track (send events)
   - GET  http://localhost:${PORT}/events (retrieve events)
   - GET  http://localhost:${PORT}/stats (view stats)
   - GET  http://localhost:${PORT}/health (health check)

📁 Tracker script available at:
   - GET  http://localhost:${PORT}/tracker.js

⚙️  Configuration:
   - Allowed domains: ${process.env.ALLOWED_DOMAINS || 'Not specified (all allowed)'}
   - IP anonymization: ${process.env.ANONYMIZE_IP === 'true' ? 'Enabled' : 'Disabled'}
   - Debug mode: ${process.env.ENABLE_DEBUG === 'true' ? 'Enabled' : 'Disabled'}
  `);
});
