const fs = require('fs');
const path = require('path');

class Logger {
  constructor(filePath) {
    this.filePath = filePath;
    this.ensureFile();
  }

  ensureFile() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(this.filePath)) {
      fs.writeFileSync(this.filePath, '[]', 'utf8');
    }
  }

  /**
   * Check if file needs rotation (exceeds size limit)
   * @param {number} maxSizeMB - Maximum file size in MB
   * @returns {boolean}
   */
  needsRotation(maxSizeMB = 10) {
    try {
      const stats = fs.statSync(this.filePath);
      const fileSizeMB = stats.size / (1024 * 1024);
      return fileSizeMB > maxSizeMB;
    } catch (e) {
      return false;
    }
  }

  /**
   * Rotate log file by archiving current and creating new one
   */
  rotateLog() {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const dir = path.dirname(this.filePath);
      const ext = path.extname(this.filePath);
      const name = path.basename(this.filePath, ext);
      const archivedPath = path.join(dir, `${name}.${timestamp}${ext}`);

      fs.renameSync(this.filePath, archivedPath);
      fs.writeFileSync(this.filePath, '[]', 'utf8');

      // Clean up old archives (keep last 10)
      this.cleanupOldLogs(dir, name, ext, 10);
    } catch (error) {
      console.error('Error rotating log file:', error);
    }
  }

  /**
   * Remove old archived log files, keeping only the most recent ones
   */
  cleanupOldLogs(dir, baseName, ext, keepCount) {
    try {
      const files = fs.readdirSync(dir)
        .filter(f => f.startsWith(baseName) && f !== `${baseName}${ext}`)
        .sort()
        .reverse();

      files.slice(keepCount).forEach(file => {
        fs.unlinkSync(path.join(dir, file));
      });
    } catch (error) {
      console.error('Error cleaning up old logs:', error);
    }
  }

  /**
   * Append event to log file with proper JSON handling
   * @param {object} event - Event object to log
   */
  append(event) {
    try {
      // Check for rotation before appending
      const maxSizeMB = parseInt(process.env.LOG_ROTATION_SIZE_MB || '10');
      if (this.needsRotation(maxSizeMB)) {
        this.rotateLog();
      }

      // Read current logs safely
      let events = [];
      try {
        const content = fs.readFileSync(this.filePath, 'utf8');
        events = JSON.parse(content) || [];
      } catch (parseError) {
        console.error('Error parsing existing logs, starting fresh:', parseError);
        events = [];
      }

      // Ensure it's an array
      if (!Array.isArray(events)) {
        events = [];
      }

      // Add new event
      events.push(event);

      // Write back atomically using temp file
      const tempPath = this.filePath + '.tmp';
      fs.writeFileSync(tempPath, JSON.stringify(events, null, 2), 'utf8');
      fs.renameSync(tempPath, this.filePath);
    } catch (error) {
      console.error('Critical error appending to log:', error);
      // Don't crash the server on logging failure
    }
  }

  /**
   * Get logs with optional filtering
   * @param {object} options - Filter options
   * @returns {array} Events matching filter
   */
  getEvents(options = {}) {
    try {
      const content = fs.readFileSync(this.filePath, 'utf8');
      let events = JSON.parse(content) || [];

      // Filter by userId if provided
      if (options.userId) {
        events = events.filter(e => e.userId === options.userId);
      }

      // Filter by date range if provided
      if (options.startDate) {
        const start = new Date(options.startDate).getTime();
        events = events.filter(e => new Date(e.timestamp).getTime() >= start);
      }

      if (options.endDate) {
        const end = new Date(options.endDate).getTime();
        events = events.filter(e => new Date(e.timestamp).getTime() <= end);
      }

      // Filter by event type if provided
      if (options.eventType) {
        events = events.filter(e => e.eventType === options.eventType);
      }

      // Limit results
      if (options.limit) {
        events = events.slice(-options.limit);
      }

      return events;
    } catch (error) {
      console.error('Error reading logs:', error);
      return [];
    }
  }
}

module.exports = Logger;
