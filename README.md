# Custom Web Analytics System

A lightweight, privacy-respecting, self-hosted web analytics platform built with Node.js and vanilla JavaScript. No database required—everything is stored in JSON files.

## Features

✅ **Privacy-First**
- User consent required (localStorage-based)
- No third-party cookies
- GDPR-friendly design
- Respects browser security policies

✅ **Lightweight**
- No database dependency
- JSON file storage
- Minimal dependencies
- Small tracking script (<10KB gzipped)

✅ **Self-Hosted**
- Run on your own server
- Full data ownership
- No external tracking providers
- Complete transparency

✅ **Cross-Domain Support**
- Track across multiple owned domains
- Persistent user IDs
- Session management
- CORS-protected

✅ **Comprehensive Tracking**
- Page views
- Time on page
- Scroll depth
- Click events
- Device info (screen resolution, user agent)
- IP address tracking (with anonymization option)

✅ **Production-Ready**
- Rate limiting
- Log rotation (10MB default)
- Input validation & sanitization
- Error handling
- Built-in analytics endpoints

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and customize:

```bash
cp .env.example .env
```

Edit `.env`:
```env
NODE_ENV=development
PORT=3000
ALLOWED_DOMAINS=http://localhost:3000,https://example.com,https://subdomain.example.com
LOG_ROTATION_SIZE_MB=10
ANONYMIZE_IP=false
ENABLE_DEBUG=true
```

### 3. Start the Server

**Development (with auto-reload):**
```bash
npm run dev
```

**Production:**
```bash
npm start
```

The server will start on `http://localhost:3000`

### 4. Verify Installation

Check if server is running:
```bash
curl http://localhost:3000/health
```

You should see: `{"status":"ok",...}`

### 5. Test Analytics

Visit the example page:
```
http://localhost:3000/example.html
```

## Architecture

```
cookies-tracking/
├── server/
│   ├── server.js              # Express app & routes
│   ├── middleware/
│   │   ├── corsConfig.js      # CORS configuration
│   │   └── rateLimiter.js     # Rate limiting
│   ├── utils/
│   │   ├── logger.js          # JSON file logging + rotation
│   │   └── helpers.js         # Validation, sanitization, etc.
│   └── logs/                  # JSON log files (auto-created)
├── public/
│   ├── tracker.js             # Client-side tracking script
│   └── example.html           # Demo page
├── package.json
├── .env.example
└── README.md
```

## Backend API

### POST /track
Send tracking event to server.

**Request:**
```json
{
  "userId": "user_123",
  "sessionId": "session_456",
  "eventType": "page_view",
  "pageURL": "https://example.com/page",
  "referrer": "https://google.com",
  "timeOnPage": 45,
  "scrollDepth": 75,
  "screenResolution": "1920x1080@2"
}
```

**Response:**
```json
{
  "success": true,
  "eventId": "550e8400-e29b-41d4-a716-446655440000",
  "message": "Event recorded"
}
```

### GET /events
Retrieve logged events with filtering.

**Query Parameters:**
- `userId` - Filter by user ID
- `eventType` - Filter by event type
- `startDate` - ISO date string
- `endDate` - ISO date string
- `limit` - Max results (default: 100)

**Example:**
```
GET /events?eventType=page_view&limit=50
```

### GET /stats
Get aggregated analytics statistics.

**Response:**
```json
{
  "totalEvents": 1523,
  "uniqueUsers": 342,
  "uniqueSessions": 521,
  "eventTypes": ["page_view", "click", "scroll", "time_spent_on_page"],
  "topPages": {
    "https://example.com/": 450,
    "https://example.com/about": 320
  },
  "avgTimeOnPage": 87,
  "avgScrollDepth": 62,
  "lastEvent": {...}
}
```

### GET /health
Health check endpoint.

## Frontend Tracker Script

The tracker script (`tracker.js`) is a self-contained JavaScript module that:

1. **Checks for consent** via `localStorage` key `tracking_consent`
2. **Manages user identification:**
   - Generates persistent user ID (first-party cookie, 1-year expiry)
   - Creates session ID (expires after 30 minutes of inactivity)
3. **Automatically tracks:**
   - Page views
   - Time spent on page
   - Scroll depth percentage
   - Click events
4. **Batches events** for efficiency (default: every 5 seconds)
5. **Uses sendBeacon** on page unload for reliability
6. **Handles multiple tabs** properly

### Installation

Add to your HTML:

```html
<script>
  window.analyticsConfig = {
    trackingURL: 'https://api.example.com/track',
    batchInterval: 5000,  // milliseconds
    enableDebug: false
  };
</script>
<script src="https://api.example.com/tracker.js"></script>
```

**Important:** Configure `analyticsConfig` BEFORE loading `tracker.js`.

### API

```javascript
// Set consent (required before tracking)
window.Analytics.setConsent(true);

// Check current consent
const consent = window.Analytics.getConsent();

// Manually track event
window.Analytics.track('custom_event', {
  itemId: 'product_123',
  category: 'electronics'
});

// Send queued events immediately
window.Analytics.send();

// Start/stop tracking
window.Analytics.start();
window.Analytics.stop();

// Get current state (for debugging)
const state = window.Analytics.getState();
```

### Configuration Options

```javascript
window.analyticsConfig = {
  // Required: URL of tracking endpoint
  trackingURL: 'https://api.example.com/track',
  
  // Milliseconds between event batch sends (default: 5000)
  batchInterval: 5000,
  
  // Enable console debug messages (default: false)
  enableDebug: false,
  
  // localStorage key for consent (default: 'tracking_consent')
  consentKey: 'tracking_consent',
  
  // Session timeout in milliseconds (default: 30 minutes)
  sessionTimeout: 30 * 60 * 1000
};
```

## Cross-Domain Setup

To track across multiple domains you own:

### 1. Host tracker.js on central domain

```
api.mydomain.com/tracker.js    # Central location
```

### 2. Update ALLOWED_DOMAINS in .env

```env
ALLOWED_DOMAINS=https://domain1.com,https://domain2.com,https://subdomain.domain1.com
```

### 3. Add script to all domains

On domain1.com:
```html
<script>
  window.analyticsConfig = {
    trackingURL: 'https://api.mydomain.com/track'
  };
</script>
<script src="https://api.mydomain.com/tracker.js"></script>
```

On domain2.com:
```html
<script>
  window.analyticsConfig = {
    trackingURL: 'https://api.mydomain.com/track'
  };
</script>
<script src="https://api.mydomain.com/tracker.js"></script>
```

### 4. Privacy Note

Users must grant consent **on each domain separately**. The tracker respects browser security boundaries and will not share cookies across unrelated domains.

## Security

### Input Validation
- All request payloads are validated on server
- Invalid fields are rejected with 400 errors
- URLs are validated as proper HTTP/HTTPS URLs

### Sanitization
- User input is sanitized to prevent XSS attacks
- HTML special characters are escaped
- String inputs are length-limited to 2000 characters

### IP Anonymization
Enable in `.env`:
```env
ANONYMIZE_IP=true
```

When enabled:
- **IPv4**: Last octet is zeroed (e.g., `192.168.1.0`)
- **IPv6**: Last 64 bits are zeroed

### CORS Protection
- Only configured domains can send events
- Credentials not required (prevent cookie leakage)
- OPTIONS requests are handled automatically

### Rate Limiting
- Default: 100 requests per 15 minutes per IP
- Configurable via environment variables

### Log File Protection
- Logs are written atomically using temp file + rename
- This prevents corruption on sudden crashes
- Automatic log rotation prevents disk space issues

## Log File Format

Each event in `server/logs/events.json`:

```json
{
  "eventId": "550e8400-e29b-41d4-a716-446655440000",
  "timestamp": "2026-02-17T10:30:45.123Z",
  "userId": "user_abc123",
  "sessionId": "session_def456",
  "eventType": "page_view",
  "pageURL": "https://example.com/page",
  "referrer": "https://google.com",
  "timeOnPage": 45,
  "scrollDepth": 78,
  "screenResolution": "1920x1080@2",
  "userAgent": "Mozilla/5.0...",
  "ipAddress": "192.168.1.0",
  "domain": "example.com"
}
```

## Log Rotation

When the log file exceeds the configured size (default: 10MB):

1. Current log file is archived with timestamp: `events.2026-02-17T10-30-45-123Z.json`
2. New empty log file is created
3. Old archives are cleaned up (keeps last 10)

Configure size in `.env`:
```env
LOG_ROTATION_SIZE_MB=10
```

## Example Queries

### Get all page views for a user
```bash
curl "http://localhost:3000/events?userId=user_123&eventType=page_view"
```

### Get events from last 24 hours
```bash
curl "http://localhost:3000/events?startDate=$(date -u -d '24 hours ago' +%Y-%m-%dT%H:%M:%SZ)"
```

### Get limited results
```bash
curl "http://localhost:3000/events?limit=20&eventType=click"
```

## Troubleshooting

### Server won't start
```
Error: Cannot find module 'express'
```
Run: `npm install`

### Events not being recorded
1. Check browser console for errors (enable debug mode)
2. Verify `trackingURL` in tracker config matches your server
3. Ensure user has granted consent: `window.Analytics.setConsent(true)`
4. Check server logs for request errors

### CORS errors
```
Cross-Origin Request Blocked
```
Solution:
1. Add your domain to `ALLOWED_DOMAINS` in `.env`
2. Restart the server: `npm start`

### Rate limiting errors
```
Too many tracking requests from this IP
```
Solution:
- Increase `RATE_LIMIT_MAX_REQUESTS` in `.env`
- Adjust `RATE_LIMIT_WINDOW_MS` for different time window

### Log file errors
```
Error reading logs: ENOENT
```
The log file will be created automatically on first event. If it persists:
1. Ensure `server/logs/` directory exists
2. Check directory permissions
3. Try: `mkdir -p server/logs`

## Production Deployment

### HTTPS Configuration
Always use HTTPS in production:

```env
NODE_ENV=production
ALLOWED_DOMAINS=https://domain1.com,https://domain2.com
```

The tracker script will automatically:
- Add `Secure` flag to cookies
- Only work over HTTPS connections

### Environment Variables

```env
NODE_ENV=production
PORT=3000
ALLOWED_DOMAINS=https://domain1.com,https://domain2.com
LOG_FILE_PATH=/var/log/analytics/events.json
LOG_ROTATION_SIZE_MB=50
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=200
ANONYMIZE_IP=true
ENABLE_DEBUG=false
```

### Scaling Considerations

Current implementation stores logs in JSON file. For high-traffic scenarios:

**Option 1: File-based (current)**
- Suitable for ~1000s of events per day
- Atomic writes prevent corruption
- Manual log archival for backup

**Option 2: Database migration**
- Switch to SQLite/PostgreSQL for better scalability
- Modify `logger.js` to use database client
- Implement proper indexing for queries

**Option 3: Cloud storage**
- Write to AWS S3, Google Cloud Storage, etc.
- Modify file I/O in `logger.js`
- Separate backup/archival process

## Privacy & Compliance

### GDPR Compliance
- ✅ Explicit consent required
- ✅ IP anonymization available
- ✅ Users can request data deletion
- ✅ No profile building across unrelated sites
- ⚠️ You are responsible for privacy policy and consent form

### CCPA Compliance
- ✅ User rights to access data
- ✅ User rights to delete data (delete log files)
- ⚠️ You must document use of analytics

### Implementation Guidance

1. **Add Consent Banner**
```html
<div id="consent-banner">
  <p>We use analytics to improve your experience.</p>
  <button onclick="window.Analytics.setConsent(true)">Accept</button>
  <button onclick="window.Analytics.setConsent(false)">Decline</button>
</div>
```

2. **Privacy Policy**
Document your use of analytics including:
- What data is collected
- How long it's retained
- How users can opt-out
- Data processing practices

3. **Data Retention**
Set up log rotation/deletion:
```javascript
// Example: Auto-delete logs older than 90 days
const deleteOldLogs = (daysOld) => {
  const cutoff = Date.now() - (daysOld * 24 * 60 * 60 * 1000);
  // Implement in logger.js
};
```

## Advanced Topics

### Custom Events

```javascript
// Track form submission
const form = document.querySelector('form');
form.addEventListener('submit', (e) => {
  window.Analytics.track('form_submit', {
    formName: e.target.name,
    fieldCount: e.target.elements.length
  });
});

// Track video playback
video.addEventListener('play', () => {
  window.Analytics.track('video_play', {
    videoId: video.id,
    duration: video.duration
  });
});

// Track file downloads
document.addEventListener('click', (e) => {
  if (e.target.href && e.target.href.includes('/download/')) {
    window.Analytics.track('download', {
      fileName: e.target.download || 'unknown'
    });
  }
});
```

### Multi-Tab Coordination

The tracker uses `sessionStorage` for session IDs, which is tab-specific. To share session across tabs:

```javascript
// Listen for cross-tab session updates
window.addEventListener('storage', (e) => {
  if (e.key === 'analytics_sessionId') {
    console.log('Session updated in another tab:', e.newValue);
  }
});
```

### Custom Reports

Query the `/events` endpoint to build reports:

```javascript
// Get events for time range
const query = new URLSearchParams({
  startDate: '2026-02-01T00:00:00Z',
  endDate: '2026-02-17T23:59:59Z',
  limit: 10000
});

fetch(`/events?${query}`)
  .then(r => r.json())
  .then(data => {
    // Process events
    console.log(`Total events: ${data.count}`);
  });
```

## License

MIT - Feel free to use for personal or commercial projects.

## Support

For issues, questions, or improvements:
1. Check the troubleshooting section
2. Review browser console logs (enable debug mode)
3. Check server logs
4. Modify as needed for your use case

---

**Built with ❤️ for privacy-conscious developers**
# Browser-Tracking
