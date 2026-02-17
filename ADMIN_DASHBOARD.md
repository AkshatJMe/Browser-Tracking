# Admin Dashboard Guide

## 🎯 Overview

The admin dashboard provides a real-time view of all user activities in a clean, simple log format. Each event is displayed as a single line with essential information and timestamp.

## 📊 Access the Dashboard

Open in your browser:
```
http://localhost:3000/admin-dashboard.html
```

Or click the link from the demo page:
- Visit: http://localhost:3000/example.html
- Click: "📊 Open Admin Dashboard"

## 🎨 Dashboard Features

### Real-Time Monitoring
- **Auto-refreshes every 5 seconds** - Always shows latest events
- **Newest events first** - Most recent activities at the top
- **Live statistics** - Total events, unique users, sessions, avg scroll depth

### One-Line Log Format
Each entry displays:
- ⏰ **Timestamp** - ISO 8601 format (MM/DD HH:MM:SS)
- 👤 **User ID** - First 12 characters of UUID
- 🏷️ **Event Type** - Color-coded badge (page_view, click, form_submit, etc.)
- 📝 **Details** - Event-specific information (page title, form fields, error message, etc.)
- 📱 **Device** - 🖥️ (desktop) or 📱 (mobile)
- 📍 **Location** - Page path or domain
- ⚙️ **Actions** - Copy JSON or view full details

### Filtering & Search

**Search by User ID:**
```
1. Type or paste user ID in the search box
2. Click "Filter" or press Enter
3. See all events for that user
```

**Filter by Event Type:**
```
1. Select from dropdown (Page View, Click, Form Submit, etc.)
2. Click "Filter"
3. View only those event types
```

**Clear Filters:**
```
Click "Clear" to reset all filters and view all events again
```

### Export Data

**Export as CSV:**
```
Click "Export CSV" button
Downloads: analytics-YYYY-MM-DD.csv
Use in Excel, Google Sheets, or data analysis tools
```

### Header Statistics

| Metric | Description |
|--------|-------------|
| **Total Events** | Sum of all tracked events |
| **Unique Users** | Count of different user IDs |
| **Sessions** | Count of different session IDs |
| **Avg Scroll** | Average scroll depth percentage |

### Event Details Modal

Click any log entry to see full details:
- **All event fields** - Every piece of data captured
- **JSON-formatted** - Easy to read and analyze
- **Context** - Complete information about the event

### Color-Coded Events

Events are color-coded by type for quick visual scanning:

| Badge | Event Type |
|-------|-----------|
| <span style="background: #e3f2fd; color: #1976d2; padding: 2px 8px; border-radius: 3px;">page_view</span> | Page view/load |
| <span style="background: #f3e5f5; color: #7b1fa2; padding: 2px 8px; border-radius: 3px;">click</span> | Element click |
| <span style="background: #fff3e0; color: #e65100; padding: 2px 8px; border-radius: 3px;">link_click</span> | Link clicked |
| <span style="background: #e8f5e9; color: #388e3c; padding: 2px 8px; border-radius: 3px;">form_submit</span> | Form submitted |
| <span style="background: #ffebee; color: #c62828; padding: 2px 8px; border-radius: 3px;">js_error</span> | JavaScript error |
| <span style="background: #ede7f6; color: #512da8; padding: 2px 8px; border-radius: 3px;">media_play</span> | Video/audio play |

Error events have a light red background for visibility.

---

## 🎮 Common Tasks

### Monitor a Specific User

```
1. Open admin dashboard
2. Enter user ID in search box
3. Click "Filter"
4. See all activity for that user
5. Look for patterns or drop-off points
```

Example: Finding conversion funnel
```
Search: user_abc123
Events shown:
- page_view: Homepage
- click: Product link
- page_view: Product page
- link_click: "Add to cart"
- form_field_focus: Email field
- (stopped here - didn't complete form)
```

### Track Error Sources

```
1. Select "JS Error" from Event Type dropdown
2. Click "Filter"
3. See all JavaScript errors
4. Click each error to view full stack trace
5. Export to track/fix bugs
```

### Analyze Video Engagement

```
1. Select "Media Play" from dropdown
2. Click "Filter"
3. See all video plays
4. Compare with "Media Complete" to find completion rate
5. Identify which videos are most watched
```

### Export for Analysis

```
1. Apply any filters you want
2. Click "Export CSV"
3. Opens in Excel/Google Sheets
4. Create pivot tables or charts
5. Share with team
```

### Find Form Drop-Off Points

```
1. Select "Form Field Focus" from dropdown
2. Click "Filter"
3. See which fields users focus on
4. Compare with "Form Submit" count
5. Identifies where users abandon forms
```

---

## 📈 Real-World Examples

### Example 1: User Conversion Funnel
```
11:30:45 | user_abc→ | page_view          | Homepage
11:30:52 | user_abc→ | link_click         | "See pricing"
11:31:00 | user_abc→ | page_view          | Pricing page
11:31:15 | user_abc→ | form_field_focus   | Email field
11:31:20 | user_abc→ | form_submit        | 3 fields       ✓ CONVERTED
```

### Example 2: Error Investigation
```
11:30:00 | user_def→ | page_view          | Dashboard
11:30:05 | user_def→ | click              | button "Export"
11:30:06 | user_def→ | js_error           | Cannot read 'data' [See details for stack trace]
11:30:07 | user_def→ | page_view          | Error page
```

### Example 3: Device Experience
```
11:30:00 | user_ghi→ | device_info 📱    | Mobile user
11:30:10 | user_ghi→ | connection_info    | 4G - 50ms RTT
11:30:20 | user_ghi→ | page_view          | Product page (3.5s load)
11:30:30 | user_ghi→ | click              | "Add to cart"
```

---

## 🔍 What Each Column Means

| Column | Meaning | Example |
|--------|---------|---------|
| **Timestamp** | When event occurred | 02/17 11:30:45 |
| **User ID** | Unique identifier | user_abc→ (truncated) |
| **Event** | What happened | page_view, click, error |
| **Details** | Specific info | "Page Title", "3 fields", "error message" |
| **Device** | 📱 mobile or 🖥️ desktop | 🖥️ or 📱 |
| **Location** | Where on your site | /products/page, /checkout |
| **Actions** | Developer tools | 📋 Copy, 👁️ Details |

---

## 🛠️ Developer Features

### Copy Event JSON
Click the 📋 button to copy the entire event as JSON:
```json
{
  "eventId": "550e8400-e29b-41d4-a716-446655440000",
  "timestamp": "2026-02-17T11:30:45.123Z",
  "userId": "user_abc123",
  "eventType": "form_submit",
  ...
}
```

### View Full Event Details
Click 👁️ or anywhere on the row to see the complete event data including:
- All tracking fields
- IP address
- Full user agent
- Connection info
- Device capabilities
- Custom event data

### Open DevTools
Press F12 to see:
- Console errors/logs
- Network requests
- Performance metrics
- LocalStorage/cookies

---

## 🔐 Privacy & Security

### What's Visible in Dashboard
- ✅ User IDs (hashed/anonymous)
- ✅ Event types and timestamps
- ✅ Page URLs and referrers
- ✅ Device info (type, resolution)
- ✅ Error messages (technical)

### What's NOT Visible
- ✗ Form input values
- ✗ Passwords or sensitive data
- ✗ Full IP addresses (anonymized if enabled)
- ✗ Authentication tokens

### Admin Access
⚠️ This dashboard is **NOT password protected**. You should:
- Only access on secure networks
- Never share URL publicly
- Put behind authentication in production
- Use firewall rules to restrict access

To add authentication, modify `admin-dashboard.html` to require a token/password.

---

## 💡 Tips & Tricks

### Tip 1: Monitor in Real-Time
Open the dashboard in a separate window while testing your site. You'll see events appear in real-time.

### Tip 2: Use Search During Testing
Test a feature → Copy your user ID → Search for it in dashboard → See all your interactions

### Tip 3: Export Before Clearing
Always export important data to CSV before manually clearing logs.

### Tip 4: Share with Team
Export CSV and share with marketing/product teams for analysis.

### Tip 5: Compare Time Ranges
- Export events from Monday
- Export events from Friday
- Compare to see patterns

---

## ⚠️ Limitations & Troubleshooting

### Dashboard Doesn't Load

**Problem:** "Cannot connect to server"

**Solution:**
```bash
# Check if backend is running
curl http://localhost:3000/health

# Should return:
{"status":"ok","timestamp":"..."}

# If not running:
npm start
```

### No Events Showing

**Problem:** Dashboard is empty

**Possible causes:**
1. No events have been tracked yet
   - Visit example.html and click around
   - Make sure to grant consent first

2. Wrong server address
   - Check URL: http://localhost:3000/admin-dashboard.html
   - Verify PORT in .env matches

3. Events are in different time zone
   - Timestamps use UTC/ISO format
   - Adjust your search by time

### Dashboard Slow with Many Events

**Problem:** Dashboard sluggish with 10,000+ events

**Solution:**
- Filter by specific event type
- Search for specific user
- Use export/external tools for large datasets
- Implement log rotation in server config

### Want to Add Authentication

**Simple approach:**
```javascript
// Add to top of admin-dashboard.html
const password = prompt('Enter admin password:');
if (password !== 'your-secret-password') {
  document.body.innerHTML = '❌ Unauthorized';
}
```

---

## 📊 Integration with External Tools

### Export to Excel
```
1. Click "Export CSV"
2. Open in Excel
3. Create pivot tables
4. Add charts
5. Share reports
```

### Import to Google Sheets
```
1. Click "Export CSV"
2. Google Sheets → File → Import
3. Select downloaded CSV
4. Analyze and visualize
```

### Send to BI Tools
```
Export CSV → Power BI / Tableau / Looker
Create dashboards and reports
```

---

## 🚀 Next Steps

1. ✅ Access the dashboard
2. 📊 Monitor real-time events
3. 🔍 Search for specific users
4. ⬇️ Export data for analysis
5. 📈 Share insights with team

See [TRACKING_GUIDE.md](TRACKING_GUIDE.md) for event types and [README.md](README.md) for complete documentation.
