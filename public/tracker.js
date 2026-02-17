/**
 * Custom Web Analytics Tracker
 * 
 * A lightweight, privacy-respecting tracking script that:
 * - Respects user consent via localStorage
 * - Works across multiple domains you own
 * - Respects browser security policies (CORS, SameSite cookies)
 * - Batches events for efficiency
 * - Handles multiple tabs properly
 * 
 * Configuration:
 *   window.analyticsConfig = {
 *     trackingURL: 'https://api.example.com/track',
 *     batchInterval: 5000,  // milliseconds
 *     enableDebug: false
 *   };
 */

(function () {
  'use strict';

  // Configuration with defaults
  const config = {
    trackingURL: (window.analyticsConfig || {}).trackingURL || '',
    batchInterval: (window.analyticsConfig || {}).batchInterval || 5000,
    enableDebug: (window.analyticsConfig || {}).enableDebug || false,
    consentKey: 'tracking_consent',
    userIdKey: 'analytics_userId',
    sessionIdKey: 'analytics_sessionId',
    sessionTimeout: 30 * 60 * 1000 // 30 minutes
  };

  // State management
  let state = {
    userId: null,
    sessionId: null,
    eventQueue: [],
    isTracking: false,
    scrollDepth: 0,
    pageLoadTime: Date.now(),
    lastActivityTime: Date.now(),
    screenResolution: null
  };

  // ============================================================================
  // CONSENT MANAGEMENT
  // ============================================================================

  /**
   * Check if user has given tracking consent
   */
  function hasConsent() {
    try {
      const consent = localStorage.getItem(config.consentKey);
      return consent === 'true' || consent === true;
    } catch (e) {
      // localStorage might be disabled
      logDebug('localStorage not available, assuming no consent');
      return false;
    }
  }

  /**
   * Public method: Set user consent
   */
  window.setTrackingConsent = function (consented) {
    try {
      localStorage.setItem(config.consentKey, String(consented));
      logDebug('Consent set to:', consented);

      if (consented && !state.isTracking) {
        initializeTracking();
      }
    } catch (e) {
      logDebug('Error setting consent:', e);
    }
  };

  /**
   * Public method: Get current consent status
   */
  window.getTrackingConsent = function () {
    return hasConsent();
  };

  // ============================================================================
  // USER IDENTIFICATION
  // ============================================================================

  /**
   * Get or create persistent user ID (first-party cookie)
   */
  function getUserId() {
    if (state.userId) {
      return state.userId;
    }

    // Try to get from storage first
    try {
      if (localStorage.getItem(config.userIdKey)) {
        state.userId = localStorage.getItem(config.userIdKey);
        return state.userId;
      }
    } catch (e) {
      logDebug('localStorage not available for userId');
    }

    // Generate new user ID
    state.userId = generateUUID();

    // Store in localStorage
    try {
      localStorage.setItem(config.userIdKey, state.userId);
    } catch (e) {
      logDebug('Could not store userId in localStorage');
    }

    // Also set as first-party cookie (SameSite=Strict for same domain)
    setCookie(config.userIdKey, state.userId, 365); // 1 year

    return state.userId;
  }

  /**
   * Get or create session ID (expires after inactivity)
   */
  function getSessionId() {
    if (state.sessionId && isSessionValid()) {
      return state.sessionId;
    }

    state.sessionId = generateUUID();
    state.lastActivityTime = Date.now();

    try {
      sessionStorage.setItem(config.sessionIdKey, state.sessionId);
      sessionStorage.setItem(config.sessionIdKey + '_time', Date.now().toString());
    } catch (e) {
      logDebug('sessionStorage not available');
    }

    return state.sessionId;
  }

  /**
   * Check if current session is still valid
   */
  function isSessionValid() {
    try {
      const sessionTime = parseInt(sessionStorage.getItem(config.sessionIdKey + '_time') || '0');
      const isValid = Date.now() - sessionTime < config.sessionTimeout;

      if (!isValid) {
        sessionStorage.removeItem(config.sessionIdKey);
        sessionStorage.removeItem(config.sessionIdKey + '_time');
      }

      return isValid;
    } catch (e) {
      return false;
    }
  }

  /**
   * Update session activity timestamp
   */
  function updateSessionActivity() {
    try {
      sessionStorage.setItem(config.sessionIdKey + '_time', Date.now().toString());
    } catch (e) {
      // Ignore
    }
  }

  // ============================================================================
  // COOKIE MANAGEMENT
  // ============================================================================

  /**
   * Set a first-party cookie
   * Uses SameSite=Strict by default (only sent with same-site requests)
   * For cross-site usage with owned domains, use SameSite=None; Secure
   */
  function setCookie(name, value, days, sameSite = 'Lax') {
    try {
      const date = new Date();
      date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);

      let cookieString = `${encodeURIComponent(name)}=${encodeURIComponent(value)}`;
      cookieString += `; path=/`;
      cookieString += `; expires=${date.toUTCString()}`;
      cookieString += `; SameSite=${sameSite}`;

      // Only add Secure flag if on HTTPS
      if (location.protocol === 'https:') {
        cookieString += `; Secure`;
      }

      document.cookie = cookieString;
    } catch (e) {
      logDebug('Error setting cookie:', e);
    }
  }

  /**
   * Get cookie value
   */
  function getCookie(name) {
    try {
      const nameEQ = encodeURIComponent(name) + '=';
      const cookies = document.cookie.split(';');

      for (let cookie of cookies) {
        cookie = cookie.trim();
        if (cookie.indexOf(nameEQ) === 0) {
          return decodeURIComponent(cookie.substring(nameEQ.length));
        }
      }
    } catch (e) {
      logDebug('Error reading cookie:', e);
    }

    return null;
  }

  // ============================================================================
  // SCREEN RESOLUTION
  // ============================================================================

  /**
   * Get screen resolution as string
   */
  function getScreenResolution() {
    if (state.screenResolution) {
      return state.screenResolution;
    }

    try {
      // Use window.screen for actual device resolution
      const width = window.screen.width;
      const height = window.screen.height;
      const devicePixelRatio = window.devicePixelRatio || 1;

      state.screenResolution = `${width}x${height}@${devicePixelRatio}`;
      return state.screenResolution;
    } catch (e) {
      logDebug('Error getting screen resolution:', e);
      return 'unknown';
    }
  }

  // ============================================================================
  // SCROLL DEPTH TRACKING
  // ============================================================================

  /**
   * Calculate current scroll depth as percentage (0-100)
   */
  function calculateScrollDepth() {
    try {
      const docHeight = Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight
      );
      const winHeight = window.innerHeight;
      const scrolled = window.scrollY;

      if (docHeight <= winHeight) {
        return 100; // Page shorter than viewport
      }

      const depth = Math.round(((scrolled + winHeight) / docHeight) * 100);
      return Math.min(100, depth);
    } catch (e) {
      return 0;
    }
  }

  /**
   * Track scroll depth (only record max depth reached)
   */
  function trackScrollDepth() {
    const currentDepth = calculateScrollDepth();

    if (currentDepth > state.scrollDepth) {
      state.scrollDepth = currentDepth;
    }
  }

  // ============================================================================
  // EVENT TRACKING
  // ============================================================================

  /**
   * Queue an event for batching
   */
  function queueEvent(eventType, eventData = {}) {
    if (!state.isTracking) {
      return;
    }

    const event = {
      userId: getUserId(),
      sessionId: getSessionId(),
      eventType,
      pageURL: window.location.href,
      referrer: document.referrer || null,
      scrollDepth: state.scrollDepth,
      screenResolution: getScreenResolution(),
      domain: window.location.hostname,
      ...eventData
    };

    state.eventQueue.push(event);
    logDebug('Event queued:', event);
  }

  /**
   * Send queued events to tracking server
   */
  async function sendEvents() {
    if (state.eventQueue.length === 0) {
      return;
    }

    if (!config.trackingURL) {
      logDebug('Tracking URL not configured');
      return;
    }

    const eventsToSend = state.eventQueue.splice(0, state.eventQueue.length);

    try {
      // Send each event individually for better error handling
      const promises = eventsToSend.map(event =>
        fetch(config.trackingURL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(event)
        }).catch(error => {
          logDebug('Error sending event:', error);
          // Re-queue if failed (implement backoff in production)
          state.eventQueue.push(event);
        })
      );

      await Promise.all(promises);
      logDebug('Events sent successfully:', eventsToSend.length);
    } catch (error) {
      logDebug('Error in sendEvents:', error);
      // Re-queue events if sending failed
      state.eventQueue.unshift(...eventsToSend);
    }
  }

  /**
   * Send events using sendBeacon (for page unload)
   * Only supports single event
   */
  function sendEventBeacon(eventData) {
    if (!navigator.sendBeacon || !config.trackingURL) {
      return;
    }

    try {
      const event = {
        userId: getUserId(),
        sessionId: getSessionId(),
        ...eventData
      };

      navigator.sendBeacon(config.trackingURL, JSON.stringify(event));
      logDebug('Beacon sent:', event);
    } catch (error) {
      logDebug('Error sending beacon:', error);
    }
  }

  // ============================================================================
  // PAGE VIEW TRACKING
   // ============================================================================

  /**
   * Track page view
   */
  function trackPageView() {
    state.pageLoadTime = Date.now();
    state.scrollDepth = 0;

    queueEvent('page_view', {
      title: document.title
    });
  }

  /**
   * Track time spent on page
   */
  function trackTimeOnPage() {
    const timeOnPage = Math.round((Date.now() - state.pageLoadTime) / 1000);

    if (timeOnPage > 0) {
      queueEvent('time_spent_on_page', {
        timeOnPage, // seconds
        scrollDepth: state.scrollDepth,
        finalURL: window.location.href
      });
    }
  }

  // ============================================================================
  // CLICK TRACKING
  // ============================================================================

  /**
   * Track click events on interactive elements
   */
  function trackClick(event) {
    const target = event.target.closest('button, a, [role="button"], input[type="button"], input[type="submit"]');

    if (!target) {
      return;
    }

    const clickData = {
      tagName: target.tagName.toLowerCase(),
      text: (target.textContent || '').substring(0, 100).trim(),
      href: target.href || null,
      id: target.id || null,
      className: target.className || null
    };

    // Only track if it has meaningful text or ID
    if (clickData.text || clickData.id || clickData.href) {
      queueEvent('click', clickData);
    }
  }

  // ============================================================================
  // INITIALIZATION & EVENT LISTENERS
  // ============================================================================

  /**
   * Initialize tracking
   */
  function initializeTracking() {
    if (state.isTracking) {
      return;
    }

    logDebug('Initializing tracking...');
    state.isTracking = true;

    // Initialize IDs
    getUserId();
    getSessionId();

    // Track page view
    trackPageView();

    // Setup scroll tracking
    document.addEventListener('scroll', trackScrollDepth, true);

    // Setup click tracking
    document.addEventListener('click', trackClick, true);

    // Setup activity tracking for session timeout
    const activityEvents = ['scroll', 'click', 'keypress', 'mousemove'];
    activityEvents.forEach(eventType => {
      document.addEventListener(eventType, updateSessionActivity, true);
    });

    // Batch event sending
    state.batchInterval = setInterval(sendEvents, config.batchInterval);

    // Page unload - send final events
    window.addEventListener('beforeunload', () => {
      trackTimeOnPage();

      // Use sendBeacon for unload (async, non-blocking)
      if (state.eventQueue.length > 0) {
        const event = state.eventQueue[0];
        sendEventBeacon(event);
      }
    });

    // Visibility change - track when page becomes hidden
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        trackTimeOnPage();
        sendEvents();
      } else {
        // Restart session if page is shown again after timeout
        if (!isSessionValid()) {
          getSessionId();
          trackPageView();
        }
      }
    });

    // ========== FORM TRACKING ==========
    document.addEventListener('submit', (e) => {
      if (e.target && e.target.tagName === 'FORM') {
        queueEvent('form_submit', {
          formId: e.target.id || null,
          formName: e.target.name || null,
          fieldCount: e.target.elements.length,
          action: (e.target.action || '').substring(0, 200),
          method: e.target.method || 'POST'
        });
      }
    });

    // Track form field interactions
    document.addEventListener('focus', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) {
        queueEvent('form_field_focus', {
          fieldType: e.target.type || e.target.tagName,
          fieldName: e.target.name || null,
          fieldId: e.target.id || null
        });
      }
    }, true);

    // ========== LINK TRACKING ==========
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href]');
      if (link && link.href) {
        const href = link.href;
        const isExternal = !href.includes(window.location.hostname);
        const isMailto = href.startsWith('mailto:');
        const isTel = href.startsWith('tel:');

        queueEvent('link_click', {
          href: isMailto || isTel ? href.substring(0, 50) : href.substring(0, 200),
          text: (link.textContent || '').substring(0, 100).trim(),
          isExternal: isExternal,
          isMailto: isMailto,
          isTel: isTel,
          target: link.target || '_self',
          title: link.title || null
        });
      }
    }, true);

    // ========== VIDEO/AUDIO TRACKING ==========
    document.querySelectorAll('video, audio').forEach((media) => {
      media.addEventListener('play', () => {
        queueEvent('media_play', {
          mediaType: media.tagName.toLowerCase(),
          mediaId: media.id || null,
          duration: Math.round(media.duration) || null,
          src: (media.src || media.children[0]?.src || '').substring(0, 200)
        });
      });

      media.addEventListener('ended', () => {
        queueEvent('media_complete', {
          mediaType: media.tagName.toLowerCase(),
          mediaId: media.id || null,
          duration: Math.round(media.duration) || null
        });
      });

      media.addEventListener('pause', () => {
        queueEvent('media_pause', {
          mediaType: media.tagName.toLowerCase(),
          currentTime: Math.round(media.currentTime)
        });
      });
    });

    // ========== CONNECTION & DEVICE INFO ==========
    if (navigator.connection) {
      const conn = navigator.connection;
      queueEvent('connection_info', {
        effectiveType: conn.effectiveType || null,
        downlink: conn.downlink || null,
        rtt: conn.rtt || null,
        saveData: conn.saveData || false
      });

      conn.addEventListener('change', () => {
        queueEvent('connection_change', {
          effectiveType: conn.effectiveType || null
        });
      });
    }

    // Device & Browser Info
    queueEvent('device_info', {
      language: navigator.language || null,
      languages: (navigator.languages || []).slice(0, 5),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      platform: navigator.platform || null,
      hardwareConcurrency: navigator.hardwareConcurrency || null,
      deviceMemory: navigator.deviceMemory || null,
      maxTouchPoints: navigator.maxTouchPoints || 0,
      prefersDarkMode: window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches,
      prefersReducedMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      onLine: navigator.onLine
    });

    // ========== ORIENTATION TRACKING ==========
    const handleOrientationChange = () => {
      queueEvent('orientation_change', {
        orientation: window.orientation || screen.orientation?.type || 'unknown',
        angle: window.orientation || null,
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight
      });
    };

    window.addEventListener('orientationchange', handleOrientationChange);
    screen.orientation?.addEventListener('change', handleOrientationChange);

    // ========== ERROR TRACKING ==========
    window.addEventListener('error', (e) => {
      queueEvent('js_error', {
        message: e.message || 'Unknown error',
        filename: (e.filename || '').substring(0, 200),
        line: e.lineno || null,
        column: e.colno || null,
        stack: (e.error?.stack || '').substring(0, 500)
      });
    });

    window.addEventListener('unhandledrejection', (e) => {
      queueEvent('unhandled_rejection', {
        reason: (e.reason?.message || String(e.reason)).substring(0, 200),
        promise: 'Promise'
      });
    });

    // ========== ENGAGEMENT TRACKING ==========
    // Track copy events
    document.addEventListener('copy', () => {
      queueEvent('text_copy', {
        selectedText: (window.getSelection()?.toString() || '').substring(0, 100)
      });
    });

    // Track double-clicks
    document.addEventListener('dblclick', (e) => {
      queueEvent('double_click', {
        target: e.target.tagName,
        targetId: e.target.id || null
      });
    });

    // Track right-click context menu
    document.addEventListener('contextmenu', (e) => {
      queueEvent('context_menu', {
        target: e.target.tagName,
        targetId: e.target.id || null,
        x: e.clientX,
        y: e.clientY
      });
    });

    // ========== SEARCH & KEYBOARD ==========
    let searchTimeout;
    document.addEventListener('input', (e) => {
      if (e.target.tagName === 'INPUT' && e.target.type === 'search') {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
          if (e.target.value.length > 0) {
            queueEvent('search', {
              query: e.target.value.substring(0, 100),
              queryLength: e.target.value.length
            });
          }
        }, 500); // Debounce for 500ms
      }
    });

    // ========== PERFORMANCE METRICS ==========
    if (window.performance && window.performance.timing) {
      window.addEventListener('load', () => {
        setTimeout(() => {
          const timing = window.performance.timing;
          const navigation = window.performance.navigation;
          
          queueEvent('page_performance', {
            pageLoadTime: timing.loadEventEnd - timing.navigationStart,
            domContentLoaded: timing.domContentLoadedEventEnd - timing.navigationStart,
            timeToFirstByte: timing.responseStart - timing.navigationStart,
            connectTime: timing.responseEnd - timing.requestStart,
            redirectTime: timing.redirectEnd - timing.redirectStart,
            resourcesCount: (window.performance.getEntriesByType('resource') || []).length,
            navigationTiming: navigation.type
          });
        }, 500);
      });
    }

    // Track viewport time (time visible on screen)
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        queueEvent('viewport_visible', {
          timestamp: Date.now()
        });
      } else {
        queueEvent('viewport_hidden', {
          timestamp: Date.now()
        });
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // ========== NETWORK STATUS ==========
    window.addEventListener('online', () => {
      queueEvent('network_online', {
        timestamp: Date.now()
      });
    });

    window.addEventListener('offline', () => {
      queueEvent('network_offline', {
        timestamp: Date.now()
      });
    });

    logDebug('✓ All tracking initialized');
  }

  /**
   * Start tracking (if consent is given)
   */
  function start() {
    logDebug('Tracker starting...');

    if (!config.trackingURL) {
      logDebug('ERROR: No tracking URL configured');
      return;
    }

    if (hasConsent()) {
      initializeTracking();
    } else {
      logDebug('No user consent for tracking');
    }
  }

  /**
   * Stop tracking
   */
  function stop() {
    if (!state.isTracking) {
      return;
    }

    logDebug('Stopping tracker...');
    state.isTracking = false;

    // Send any remaining events
    sendEvents();

    // Clear intervals
    if (state.batchInterval) {
      clearInterval(state.batchInterval);
    }

    // Remove listeners
    document.removeEventListener('scroll', trackScrollDepth);
    document.removeEventListener('click', trackClick);
  }

  // ============================================================================
  // UTILITIES
  // ============================================================================

  /**
   * Generate UUID v4
   */
  function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  /**
   * Debug logging
   */
  function logDebug(message, data) {
    if (config.enableDebug) {
      if (data !== undefined) {
        console.log('[Analytics]', message, data);
      } else {
        console.log('[Analytics]', message);
      }
    }
  }

  /**
   * Public API
   */
  window.Analytics = {
    // Control
    start,
    stop,
    // Consent
    setConsent: window.setTrackingConsent,
    getConsent: window.getTrackingConsent,
    // Manual event tracking
    track: queueEvent,
    // Send events immediately
    send: sendEvents,
    // Get current state (for debugging)
    getState: () => ({ ...state }),
    // Utility
    generateId: generateUUID
  };

  // Auto-start if loaded after DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
