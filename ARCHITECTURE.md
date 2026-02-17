# Architecture & Design

## System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    YOUR WEBSITE                              │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ HTML                                                 │   │
│  │ <script src="https://api.mydomain.com/tracker.js"> │   │
│  │                                                      │   │
│  │ ┌────────────────────────────────────────────────┐  │   │
│  │ │ tracker.js (~10KB, self-contained)             │  │   │
│  │ │ - Checks localStorage for consent              │  │   │
│  │ │ - Creates persistent userId (first-party)      │  │   │
│  │ │ - Creates session ID (30 min timeout)          │  │   │
│  │ │ - Tracks: page views, clicks, scroll, time     │  │   │
│  │ │ - Batches events every 5 seconds               │  │   │
│  │ │ - Sends via fetch (or sendBeacon on unload)    │  │   │
│  │ └────────────────────────────────────────────────┘  │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ POST /track
                            │ (batched JSON events)
                            │ CORS enabled only for allowed domains
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                  YOUR ANALYTICS SERVER                       │
│              (Node.js + Express, single process)             │
│                                                               │
│  PORT 3000                                                    │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Express Routes                                       │   │
│  │                                                      │   │
│  │  POST /track                                        │   │
│  │    ├─ Rate Limiter (100 req / 15 min)              │   │
│  │    ├─ CORS Check (only allowed domains)            │   │
│  │    ├─ Validate payload (required fields, URL format)│   │
│  │    ├─ Sanitize input (prevent XSS)                 │   │
│  │    ├─ Extract IP (handle proxies)                  │   │
│  │    ├─ Optionally anonymize IP                      │   │
│  │    └─ Append to log file                           │   │
│  │                                                      │   │
│  │  GET /events?userId=...&eventType=...&limit=50     │   │
│  │    └─ Query events with filtering                  │   │
│  │                                                      │   │
│  │  GET /stats                                         │   │
│  │    └─ Analytics summary (unique users, pages, etc) │   │
│  │                                                      │   │
│  │  GET /health                                        │   │
│  │    └─ Health check endpoint                        │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Logger (server/utils/logger.js)                      │   │
│  │                                                      │   │
│  │ ├─ Append event atomically (temp file + rename)    │   │
│  │ ├─ Auto-rotate when > 10MB (configurable)          │   │
│  │ ├─ Archive old logs with timestamp                 │   │
│  │ ├─ Keep last 10 archives                           │   │
│  │ └─ Query events with filters                       │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ server/logs/events.json                             │   │
│  │                                                      │   │
│  │ [                                                   │   │
│  │   {                                                 │   │
│  │     "eventId": "uuid",                              │   │
│  │     "timestamp": "2026-02-17T10:30:45.123Z",       │   │
│  │     "userId": "user_abc123",                        │   │
│  │     "sessionId": "session_def456",                  │   │
│  │     "eventType": "page_view",                       │   │
│  │     "pageURL": "https://example.com/page",         │   │
│  │     "referrer": "https://google.com",              │   │
│  │     "timeOnPage": 45,                               │   │
│  │     "scrollDepth": 78,                              │   │
│  │     "screenResolution": "1920x1080@2",             │   │
│  │     "userAgent": "Mozilla/5.0...",                 │   │
│  │     "ipAddress": "192.168.1.0",                    │   │
│  │     "domain": "example.com"                         │   │
│  │   },                                                │   │
│  │   {...more events...}                              │   │
│  │ ]                                                   │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

---

## Data Flow

### 1. Page Load
```
User visits website
  ↓
tracker.js loads (auto-start)
  ↓
Check: Is consent granted? (localStorage.tracking_consent)
  ├─ YES: Initialize tracking
  │   ├─ Create/retrieve userId (first-party cookie)
  │   ├─ Create/retrieve sessionId (sessionStorage)
  │   ├─ Queue "page_view" event
  │   └─ Set up event listeners (scroll, click, unload)
  │
  └─ NO: Do nothing (user has not consented)
```

### 2. User Interaction
```
User scrolls, clicks, or interacts
  ↓
Event listener fires
  ├─ Calculate scroll depth %
  ├─ Track click target (button, link, form) 
  ├─ Build event object with context data
  └─ Queue in eventQueue (not sent yet)

Every 5 seconds (configurable):
  ↓
Batch send queued events
  ├─ Fetch POST /track with all events
  └─ Clear queue on success (or retry on failure)
```

### 3. Page Unload
```
User closes tab or navigates away
  ↓
beforeunload event fires
  ├─ Calculate "time_spent_on_page"
  ├─ Prepare final event
  └─ Use navigator.sendBeacon() for reliable delivery
      (non-blocking, works even if page unloads)
```

### 4. Server Processing
```
POST /track request arrives
  ├─ [MIDDLEWARE] Rate limiter checks (100 req/15 min)
  ├─ [MIDDLEWARE] CORS validation (origin check)
  │
  ├─ [HANDLER] Validate payload structure
  │   ├─ Required: userId, sessionId, eventType, pageURL
  │   ├─ Reject if invalid (400 error)
  │   └─ Reject if domain not in ALLOWED_DOMAINS
  │
  ├─ [SECURITY] Sanitize all strings
  │   └─ Escape HTML, limit length, prevent XSS
  │
  ├─ [SECURITY] Extract & optionally anonymize IP
  │   ├─ Get from X-Forwarded-For (proxies) or socket
  │   └─ If ANONYMIZE_IP: zero last octet/suffix
  │
  ├─ [LOGGER] Append to events.json simultaneously
  │   ├─ Write to temp file first
  │   └─ Atomic rename (prevents corruption)
  │
  ├─ [ROTATION] Check file size
  │   └─ If > 10MB: archive and create new file
  │
  └─ [RESPONSE] Return 202 Accepted with eventId
```

---

## Concurrency & Thread Safety

### Single Process
The entire system runs in a **single Node.js process**. This provides:
- ✅ Simple state management
- ✅ No inter-process communication needed
- ✅ Small memory footprint (~50MB)
- ✅ Easy to deploy

### Atomic File Writes
To prevent corruption from simultaneous writes:
```javascript
// Instead of:
fs.writeFileSync(path, data);  // Dangerous!

// We do:
fs.writeFileSync(tmpPath, data);
fs.renameSync(tmpPath, finalPath);  // Atomic!
```

This ensures:
- ✅ Log file never partially written
- ✅ Safe even with sudden crashes
- ✅ Multiple requests don't corrupt data

### Rate Limiting
Prevents abuse from single IP:
```
Per IP: Max 100 requests per 15 minutes
When exceeded: HTTP 429 Too Many Requests
Tracks by:
  - X-Forwarded-For header (if behind proxy)
  - Socket remoteAddress (direct connection)
```

---

## Security Architecture

```
Browser → Network → Server
  ↓       ↓         ↓
  
ORIGIN   CORS      INPUT
SAFETY   CHECK     VALIDATION
  ↓       ↓         ↓
  
tracker.js     validate        Server
controls       payload         rejects
when to        structure       invalid
send           and fields      requests
  ↓            ↓              ↓

SameSite       Only allow     Sanitize
cookies        configured     all strings
prevent        domains        and limit
CSRF           (allowlist)    length
  ↓            ↓              ↓

Consent        HTTPS          Rate
required       +Secure        limit
(no           flags on        (prevent
tracking      HTTPS           abuse)
without)       ↓              ↓
              TLS
              encryption      IP
                              anonym
                              (optional)
```

### Consent System
```
User visits website
  ↓
Check localStorage['tracking_consent']
  ├─ 'true':  Active tracking (tracker.js enabled)
  ├─ 'false': Not tracking (tracker.js disabled)
  └─ null:    Asking user (show consent banner)

User clicks "Accept":
  └─ localStorage.setItem('tracking_consent', 'true')
      → tracker.js starts recording
      
User clicks "Decline":
  └─ localStorage.setItem('tracking_consent', 'false')
      → tracker.js does nothing
```

### Cross-Domain Tracking
For domains you own (legal approach):

```
Domain A (site1.com)        Domain B (site2.com)
  │                            │
  └─ Load tracker.js ──┐      ┌─ Load tracker.js
    from api.com      │      │  from api.com
                      │      │
    userId:           │      │
    "user_abc" (shared) ←────→ "user_abc" (same)
    
    sessionId:        │      │
    "sess_123"        │      │ "sess_456"
    (different)       │      │ (different - per tab)
                      ↓      ↓
                    POST /track
                    (cors validates origin)
                      ↓
                  Analytics Server
                  api.com
                      ↓
                  events.json
                  (unified log)
```

Why this is privacy-respecting:
- ✅ First-party cookies (not third-party)
- ✅ User controls consent per-domain
- ✅ Browser can't block (CORS respects browser policy)
- ✅ You own all domains (not selling data to third party)

---

## Event Data Schema

```json
{
  "eventId": "550e8400-e29b-41d4-a716-446655440000",
  
  "timestamp": "2026-02-17T10:30:45.123Z",
  
  "userId": "user_abc123",
  "sessionId": "session_def456",
  
  "eventType": "page_view|click|scroll|time_spent_on_page|custom_event",
  
  "pageURL": "https://example.com/page?param=value",
  "referrer": "https://google.com/search?q=...",
  "domain": "example.com",
  
  "timeOnPage": 45,
  "scrollDepth": 78,
  "screenResolution": "1920x1080@2",
  
  "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)...",
  "ipAddress": "192.168.1.0",
  
  "customData": {}
}
```

---

## Storage & Persistence

### Log File Structure
```
server/logs/
  ├── events.json               (current, < 10MB)
  ├── events.2026-02-17T10-30.json  (archive 1)
  ├── events.2026-02-17T09-15.json  (archive 2)
  ├── events.2026-02-17T08-00.json  (archive 3)
  └── ... (up to 10 archives kept)
```

### Rotation Trigger
```javascript
fileSize (MB) → Exceeds 10MB → Archive → Reset
                 ↓
            events.json → events.2026-02-17T10-30.json
            new empty   → kept for backup

Auto-cleanup:  Keep last 10 archives only
```

### Query Performance
- ✅ Full table scan (JSON is small, < 100K events ~50-100MB max)
- ✅ In-memory filtering (fast for most queries)
- ⚠️ Scaling: For 1M+ events, consider migration to database

---

## Configuration Hierarchy

```
1. Environment Variables (.env)
   ↓
2. JavaScript (hardcoded defaults in code)
   ↓
3. Applied Config (used by app)

Example for trackingURL:
  1. window.analyticsConfig.trackingURL
  2. OR tracker.js default: ''
  3. User must set OR website won't track
```

### Environment Variable Override
```bash
# Command line override
PORT=8080 npm start

# .env file
PORT=3000

# Code default (if .env not set)
const PORT = process.env.PORT || 3000
```

---

## Scalability Considerations

### Current: JSON File (Good for)
- ✅ < 100K events/day
- ✅ Single server
- ✅ Development/testing
- ✅ Small business
- ✅ Zero external dependencies
- ✅ Easy backup (just copy file)

### If you outgrow this approach:

#### Option 1: SQLite (Good for)
- ✅ 1M+ events
- ✅ Still file-based (good for shared hosting)
- ✅ Better query performance
- ✅ Built-in transactions

Implement:
```javascript
// Modify logger.js
const sqlite3 = require('sqlite3');
const db = new sqlite3.Database('events.db');

function append(event) {
  db.run(
    'INSERT INTO events VALUES (?,?,?,...)',
    [event.eventId, event.timestamp, ...]
  );
}
```

#### Option 2: PostgreSQL (Good for)
- ✅ 10M+ events
- ✅ Distributed queries
- ✅ Replication/backup
- ✅ Complex analytics

#### Option 3: Cloud Storage (Good for)
- ✅ Zero ops
- ✅ Auto-scaling
- ✅ Long-term archival

---

## Deployment Architecture

### Local Development
```
npm run dev
Node.js single process
Tracks to: server/logs/events.json
```

### Single Server (VPS/Dedicated)
```
[Tracker.js] ──HTTPS──> [Firewall]
                           ↓
                    [nginx/LB]
                           ↓
                    [Node.js Port 3000]
                           ↓
                    [server/logs/]  (mounted volume)
```

### Multiple Servers (Advanced)
```
[Tracker.js] ──HTTPS──> [nginx LB]
                           ├─> [Node.js #1]
                           ├─> [Node.js #2]
                           └─> [Node.js #3]
                               ↓
                        [NFS/Shared Storage]
                           ↓
                        [events.json]
```

Problems with shared storage:
- ⚠️ File sync delays
- ⚠️ Lock contention
- ✅ Solution: Use database instead

---

## Monitoring

### Health Check
```bash
curl http://localhost:3000/health
{"status":"ok","timestamp":"2026-02-17T10:30:45.123Z"}
```

### Check Log File Size
```bash
du -h server/logs/events.json
```

### Watch Events in Real-Time
```bash
tail -f server/logs/events.json | jq .
```

### Count Events by Type
```bash
jq '[.[].eventType] | unique_by(.) | group_by(.) | map({key: .[0], count: length})' server/logs/events.json
```

### Count Unique Users
```bash
jq '[.[].userId] | unique | length' server/logs/events.json
```

---

## Privacy & Data Retention

### What Data is Stored
- Event ID (unique per event)
- Timestamp
- User ID (persistent per browser)
- Session ID (per tab)
- Event type and page context
- Device info (screen, browser)
- IP address (optional anonymization)

### What is NOT Stored
- ✅ Passwords
- ✅ Credit cards
- ✅ Personally identifiable information
- ✅ Cookie contents
- ✅ Form data
- ✅ Authentication tokens

### How to Delete Data

By user:
```bash
# Get all events for a user
curl "http://localhost:3000/events?userId=USER_ID" | \
  jq '[.[].eventId]'

# Manually edit server/logs/events.json
# Open file, find entries with userId, delete their objects
# Save file
```

By date range:
```bash
# Use /events endpoint to export
# Export to CSV/Excel
# Delete events older than 90 days

# Or modify logger.js to auto-delete:
if (new Date(event.timestamp) < cutoffDate) {
  events = events.filter(e => e !== event);
}
```

---

See [README.md](README.md) for complete documentation.
