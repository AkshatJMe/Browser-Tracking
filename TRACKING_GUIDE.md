# Complete Tracking Guide

This guide documents all the events that the enhanced tracker automatically captures.

---

## 📊 Automatic Event Types

### Core Events

#### `page_view`
Fired when a page loads.

```json
{
  "eventType": "page_view",
  "eventId": "uuid",
  "timestamp": "2026-02-17T10:30:45.123Z",
  "userId": "user_abc",
  "sessionId": "session_123",
  "pageURL": "https://example.com/page",
  "title": "Page Title"
}
```

#### `time_spent_on_page`
Fired when user leaves page or closes tab.

```json
{
  "eventType": "time_spent_on_page",
  "timeOnPage": 45,
  "scrollDepth": 78,
  "finalURL": "https://example.com/page"
}
```

#### `click`
Fired when user clicks button, link, or form element.

```json
{
  "eventType": "click",
  "tagName": "button",
  "text": "Submit",
  "href": null,
  "id": "submit-btn",
  "className": "btn-primary"
}
```

---

### 🔗 Link Tracking

#### `link_click`
Detailed tracking for all link interactions.

```json
{
  "eventType": "link_click",
  "href": "https://example.com/page",
  "text": "Click here",
  "isExternal": false,
  "isMailto": false,
  "isTel": false,
  "target": "_blank",
  "title": "Link title"
}
```

**Query example:**
```bash
# Get all external links clicked
curl "http://localhost:3000/events?eventType=link_click" | jq '.[] | select(.isExternal == true)'
```

---

### 📝 Form Tracking

#### `form_submit`
When a form is submitted.

```json
{
  "eventType": "form_submit",
  "formId": "contact-form",
  "formName": "contact",
  "fieldCount": 5,
  "action": "/submit",
  "method": "POST"
}
```

#### `form_field_focus`
When user focuses on form field.

```json
{
  "eventType": "form_field_focus",
  "fieldType": "text",
  "fieldName": "email",
  "fieldId": "email-input"
}
```

**Query example:**
```bash
# Find where users drop off (focused but didn't submit)
curl "http://localhost:3000/events?eventType=form_field_focus" | \
  jq -r '.[] | select(.fieldName == "password") | .userId' | sort | uniq -c
```

---

### 🎬 Media Tracking

#### `media_play`
When video or audio starts playing.

```json
{
  "eventType": "media_play",
  "mediaType": "video",
  "mediaId": "main-video",
  "duration": 300,
  "src": "https://example.com/video.mp4"
}
```

#### `media_pause`
When video or audio is paused.

```json
{
  "eventType": "media_pause",
  "mediaType": "video",
  "currentTime": 45
}
```

#### `media_complete`
When video or audio finishes.

```json
{
  "eventType": "media_complete",
  "mediaType": "video",
  "duration": 300
}
```

**Query example:**
```bash
# Track video completion rate
curl "http://localhost:3000/events?eventType=media_play" | jq 'length' > plays.txt
curl "http://localhost:3000/events?eventType=media_complete" | jq 'length' > completions.txt
# Completion rate = completions / plays
```

---

### 🌐 Network & Connection

#### `connection_info`
Initial connection info when page loads.

```json
{
  "eventType": "connection_info",
  "effectiveType": "4g",
  "downlink": 5.5,
  "rtt": 50,
  "saveData": false
}
```

#### `connection_change`
When connection type changes (e.g., WiFi → 4G).

```json
{
  "eventType": "connection_change",
  "effectiveType": "4g"
}
```

#### `network_online`
When user regains internet connection.

```json
{
  "eventType": "network_online",
  "timestamp": "2026-02-17T10:30:45.123Z"
}
```

#### `network_offline`
When user loses internet connection.

```json
{
  "eventType": "network_offline",
  "timestamp": "2026-02-17T10:30:45.123Z"
}
```

**Query example:**
```bash
# Find users on slow connections
curl "http://localhost:3000/events?eventType=connection_info" | \
  jq '.[] | select(.rtt > 100 or .effectiveType == "slow-2g")'
```

---

### 📱 Device & Browser Info

#### `device_info`
User's device and browser information.

```json
{
  "eventType": "device_info",
  "language": "en-US",
  "languages": ["en-US", "en"],
  "timezone": "America/New_York",
  "platform": "Win32",
  "hardwareConcurrency": 8,
  "deviceMemory": 16,
  "maxTouchPoints": 0,
  "prefersDarkMode": true,
  "prefersReducedMotion": false,
  "onLine": true
}
```

**Query example:**
```bash
# Find dark mode users
curl "http://localhost:3000/events?eventType=device_info" | \
  jq '.[] | select(.prefersDarkMode == true)' | jq -r '.userId' | sort | uniq | wc -l
```

---

### 🔄 Orientation & Viewport

#### `orientation_change`
When device orientation changes.

```json
{
  "eventType": "orientation_change",
  "orientation": "portrait",
  "angle": 0,
  "innerWidth": 375,
  "innerHeight": 812
}
```

#### `viewport_visible`
When page becomes visible (tab focused).

```json
{
  "eventType": "viewport_visible",
  "timestamp": "2026-02-17T10:30:45.123Z"
}
```

#### `viewport_hidden`
When page becomes hidden (tab out of focus).

```json
{
  "eventType": "viewport_hidden",
  "timestamp": "2026-02-17T10:30:45.123Z"
}
```

---

### ✏️ Text & Engagement

#### `text_copy`
When user copies text.

```json
{
  "eventType": "text_copy",
  "selectedText": "This is the copied text"
}
```

#### `double_click`
When user double-clicks.

```json
{
  "eventType": "double_click",
  "target": "p",
  "targetId": null
}
```

#### `context_menu`
When user right-clicks.

```json
{
  "eventType": "context_menu",
  "target": "img",
  "targetId": "hero-image",
  "x": 250,
  "y": 400
}
```

#### `search`
When user types in search field (debounced 500ms).

```json
{
  "eventType": "search",
  "query": "analytics tracker",
  "queryLength": 18
}
```

**Query example:**
```bash
# Most popular searches
curl "http://localhost:3000/events?eventType=search" | \
  jq -r '.[] | .query' | sort | uniq -c | sort -rn | head -10
```

---

### 🚨 Error Tracking

#### `js_error`
When a JavaScript error occurs.

```json
{
  "eventType": "js_error",
  "message": "Cannot read property 'foo' of undefined",
  "filename": "https://example.com/app.js",
  "line": 42,
  "column": 15,
  "stack": "Error: ... at function (...)"
}
```

#### `unhandled_rejection`
When a Promise is rejected without a handler.

```json
{
  "eventType": "unhandled_rejection",
  "reason": "Network error",
  "promise": "Promise"
}
```

**Query example:**
```bash
# Get error frequency
curl "http://localhost:3000/events?eventType=js_error" | \
  jq -r '.[] | .message' | sort | uniq -c | sort -rn
```

---

### ⚡ Performance Metrics

#### `page_performance`
Detailed timing metrics for page load.

```json
{
  "eventType": "page_performance",
  "pageLoadTime": 1234,
  "domContentLoaded": 856,
  "timeToFirstByte": 200,
  "connectTime": 145,
  "redirectTime": 50,
  "resourcesCount": 23,
  "navigationTiming": "navigate"
}
```

**Query example:**
```bash
# Average page load time
curl "http://localhost:3000/events?eventType=page_performance" | \
  jq '[.[].pageLoadTime] | add / length'
```

---

### 🖥️ Scroll Depth Tracking

Scroll depth is tracked automatically with every event up to maximum reached.

```json
{
  "scrollDepth": 78
}
```

This is included in:
- `time_spent_on_page`
- All user interaction events

**Query example:**
```bash
# Average scroll depth
curl "http://localhost:3000/events?eventType=time_spent_on_page" | \
  jq '[.[].scrollDepth] | add / length'
```

---

## 🔍 Querying Tracked Events

### Get All Events of a Type
```bash
curl "http://localhost:3000/events?eventType=link_click"
```

### Get Events for Specific User
```bash
curl "http://localhost:3000/events?userId=USER_ID"
```

### Get Events from Last 24 Hours
```bash
YESTERDAY=$(date -u -d '24 hours ago' +%Y-%m-%dT%H:%M:%SZ)
curl "http://localhost:3000/events?startDate=$YESTERDAY"
```

### Limit Results
```bash
curl "http://localhost:3000/events?limit=100"
```

### Combine Filters
```bash
curl "http://localhost:3000/events?userId=USER_ID&eventType=link_click&limit=50"
```

### Get Stats
```bash
curl "http://localhost:3000/stats"
```

---

## 📈 Analytics Queries with jq

### Most Visited Pages
```bash
curl "http://localhost:3000/events?eventType=page_view" | \
  jq -r '.[] | .pageURL' | sort | uniq -c | sort -rn
```

### User Engagement by Session
```bash
curl "http://localhost:3000/events" | \
  jq -r '.[] | [.sessionId, .eventType] | @csv' | \
  sort | uniq -c | sort -rn
```

### Form Completion Rate
```bash
SUBMITTED=$(curl -s "http://localhost:3000/events?eventType=form_submit" | jq 'length')
FOCUSED=$(curl -s "http://localhost:3000/events?eventType=form_field_focus" | jq 'length')
echo "Completion rate: $((SUBMITTED * 100 / FOCUSED))%"
```

### Media Engagement
```bash
curl "http://localhost:3000/events?eventType=media_play" | \
  jq -r '.[] | [.mediaType, .mediaId] | @csv' | \
  sort | uniq -c | sort -rn
```

### Error Frequency by User
```bash
curl "http://localhost:3000/events?eventType=js_error" | \
  jq -r '.[] | [.userId, .message] | @csv' | \
  sort | uniq -c | sort -rn
```

### Average Session Duration
```bash
curl "http://localhost:3000/events?eventType=time_spent_on_page" | \
  jq '[.[].timeOnPage] | add / length'
```

---

## 🎯 Real-World Use Cases

### 1. Identify Drop-Off Points
```bash
# Find where users leave (last event before high time gap)
curl "http://localhost:3000/events" | \
  jq -s 'group_by(.sessionId)[] | sort_by(.timestamp) | [-1, -2]'
```

### 2. Track Conversion Funnel
```bash
# Track progression: page_view → form_field_focus → form_submit
curl "http://localhost:3000/events?eventType=page_view" | jq length > step1.txt
curl "http://localhost:3000/events?eventType=form_field_focus" | jq length > step2.txt
curl "http://localhost:3000/events?eventType=form_submit" | jq length > step3.txt
```

### 3. Find Technical Issues
```bash
# Users experiencing errors and their actions before error
curl "http://localhost:3000/events" | \
  jq -s 'group_by(.userId)[] | 
    if (map(.eventType) | contains(["js_error"])) 
    then . else empty end'
```

### 4. Mobile vs Desktop
```bash
curl "http://localhost:3000/events?eventType=device_info" | \
  jq '[.[] | select(.maxTouchPoints > 0)] | length'
```

### 5. Offline Usage
```bash
# Users who went offline and came back online
curl "http://localhost:3000/events" | \
  jq 'group_by(.userId)[] | 
    if (map(.eventType) | contains(["network_offline", "network_online"])) 
    then .[] else empty end'
```

### 6. Dark Mode Adoption
```bash
curl "http://localhost:3000/events?eventType=device_info" | \
  jq '[.[] | select(.prefersDarkMode == true)] | length' > dark_users.txt
curl "http://localhost:3000/events?eventType=device_info" | \
  jq 'length' > total_users.txt
```

---

## 💡 Custom Event Tracking

You can also manually track custom events:

```javascript
// In your page code
window.Analytics.track('user_signup', {
  planType: 'premium',
  referralSource: 'google'
});

window.Analytics.track('purchase_complete', {
  amount: 99.99,
  currency: 'USD',
  items: 3
});

window.Analytics.track('feature_used', {
  featureName: 'export_pdf',
  isFirstTime: true
});
```

---

## 📊 Recommended Events to Monitor

### For Product Teams
- ✅ `page_view` - Traffic
- ✅ `time_spent_on_page` - Engagement
- ✅ `scroll_depth` - Content consumption
- ✅ `form_submit` - Conversions
- ✅ `js_error` - Technical issues

### For Performance Teams
- ✅ `page_performance` - Load times
- ✅ `network_online/offline` - Connectivity
- ✅ `connection_info` - Device capabilities
- ✅ `js_error` - Bugs

### For Content Teams
- ✅ `page_view` - Traffic per page
- ✅ `link_click` - Internal navigation
- ✅ `text_copy` - Engagement with content
- ✅ `time_spent_on_page` - Article engagement

### For E-Commerce
- ✅ Custom `add_to_cart` - Shopping behavior
- ✅ Custom `product_view` - Product interest
- ✅ `form_submit` - Checkout progress
- ✅ `link_click` - Product navigation

---

## 🔐 Privacy & Data Retention

All tracked events include:
- ✅ User consent validation
- ✅ No sensitive data
- ✅ Optional IP anonymization
- ✅ Session-based identification

To delete events for a user:
```bash
# Export user events
curl "http://localhost:3000/events?userId=USER_ID" > user_events.json

# Manually edit server/logs/events.json to remove entries

# Or query to verify deletion
curl "http://localhost:3000/events?userId=USER_ID"
```

---

See [README.md](README.md) for complete documentation and [ARCHITECTURE.md](ARCHITECTURE.md) for technical details.
