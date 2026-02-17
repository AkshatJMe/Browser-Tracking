# 🚀 Quick Start (5 minutes)

## Windows Users

```bash
# 1. Run setup
setup.bat

# 2. Start server
npm start

# 3. Open browser
http://localhost:3000/example.html
```

## macOS / Linux Users

```bash
# 1. Run setup
chmod +x setup.sh
./setup.sh

# 2. Start server
npm start

# 3. Open browser
http://localhost:3000/example.html
```

---

## Manual Setup (if script fails)

```bash
# 1. Install dependencies
npm install

# 2. Create config
cp .env.example .env

# 3. Start server
npm start

# 4. Open http://localhost:3000/example.html
```

---

## What You Get Immediately

✅ **Working server** on `http://localhost:3000`  
✅ **Demo page** with consent UI  
✅ **Real tracking** - events saved to `server/logs/events.json`  
✅ **Analytics endpoints** - view what's being tracked  
✅ **Vanilla JS tracker** - no dependencies, works everywhere  

---

## Next: Configuration

Edit `.env` to customize:

```env
# Your server port
PORT=3000

# CORS: Which domains can submit events
ALLOWED_DOMAINS=http://localhost:3000,https://example.com

# Log file will auto-rotate above this size
LOG_ROTATION_SIZE_MB=10

# Rate limit: max requests per window
RATE_LIMIT_MAX_REQUESTS=100

# Anonymize IPs (true = last octet becomes .0)
ANONYMIZE_IP=false

# Console debug in tracker.js
ENABLE_DEBUG=false
```

---

## Cross-Domain Setup

To track across multiple sites you own:

### 1. Host tracker on central domain
```
api.mycompany.com/tracker.js
```

### 2. Update ALLOWED_DOMAINS in .env
```env
ALLOWED_DOMAINS=https://site1.mycompany.com,https://site2.mycompany.com
```

### 3. Restart server
```bash
npm start
```

### 4. Add to each site
```html
<!-- On site1.mycompany.com -->
<script>
  window.analyticsConfig = {
    trackingURL: 'https://api.mycompany.com/track'
  };
</script>
<script src="https://api.mycompany.com/tracker.js"></script>
```

```html
<!-- On site2.mycompany.com -->
<script>
  window.analyticsConfig = {
    trackingURL: 'https://api.mycompany.com/track'
  };
</script>
<script src="https://api.mycompany.com/tracker.js"></script>
```

---

## Common Tasks

### View tracked events
```bash
# All events
curl http://localhost:3000/events

# Just page views
curl http://localhost:3000/events?eventType=page_view

# For specific user
curl http://localhost:3000/events?userId=USER_ID
```

### View analytics summary
```bash
curl http://localhost:3000/stats
```

### Enable debug mode in tracker
```html
<script>
  window.analyticsConfig = {
    trackingURL: 'http://localhost:3000/track',
    enableDebug: true  // ← See logs in console
  };
</script>
```

### Test tracking without browser
```bash
curl -X POST http://localhost:3000/track \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "test_user",
    "sessionId": "test_session",
    "eventType": "page_view",
    "pageURL": "http://localhost:3000/example.html",
    "referrer": null
  }'
```

### Delete all logs
```bash
rm server/logs/events.json
# Next event will recreate it
```

### Increase from 10MB to 100MB before rotation
```env
# .env
LOG_ROTATION_SIZE_MB=100
```

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Port 3000 already in use | Change `PORT=3000` in .env to `PORT=3001` |
| CORS errors | Add your domain to `ALLOWED_DOMAINS` in .env, restart server |
| Events not saving | Check `server/logs/` folder exists, check file permissions |
| Tracker not working | Open DevTools (F12), check Console tab, enable `enableDebug: true` |
| Can't connect to server | Open http://localhost:3000/health, should see `{"status":"ok"}` |

---

## What's in the Box

[server/server.js](../server/server.js) - Express app with all routes  
[server/utils/logger.js](../server/utils/logger.js) - JSON file logging with rotation  
[server/utils/helpers.js](../server/utils/helpers.js) - Validation, sanitization, IP handling  
[server/middleware/corsConfig.js](../server/middleware/corsConfig.js) - CORS setup  
[server/middleware/rateLimiter.js](../server/middleware/rateLimiter.js) - Rate limiting  
[public/tracker.js](../public/tracker.js) - Lightweight JS tracker (~10KB)  
[public/example.html](../public/example.html) - Full demo with UI  

---

## Next Steps

1. ✅ Server is running
2. 📊 View demo page with tracking
3. 📁 Check `server/logs/events.json` - your data
4. 🌐 Add to your real website
5. 📈 View analytics at `/stats` endpoint

---

## Production Checklist

- [ ] Update `.env` for production
- [ ] Set `ALLOWED_DOMAINS` to your real domains only
- [ ] Set `NODE_ENV=production`
- [ ] Enable `ANONYMIZE_IP=true` for privacy
- [ ] Use HTTPS everywhere (`https://` domains)
- [ ] Set up log backup/archival strategy
- [ ] Add consent banner to your website
- [ ] Update privacy policy
- [ ] Monitor `server/logs/` disk space
- [ ] Test cross-domain tracking

See [README.md](../README.md) for complete documentation.
