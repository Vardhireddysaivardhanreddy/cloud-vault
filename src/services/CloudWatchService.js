/**
 * CloudWatchService.js — Simulated AWS CloudWatch Logging & Monitoring
 * 
 * In production, this would use AWS CloudWatch:
 *   import { CloudWatchLogsClient, PutLogEventsCommand } from '@aws-sdk/client-cloudwatch-logs';
 * 
 * In Spring Boot:
 *   @Slf4j
 *   public class FileService {
 *     public void uploadFile(MultipartFile file) {
 *       log.info("File uploaded: {}", file.getOriginalFilename());
 *     }
 *   }
 * 
 * This service logs all operations for:
 * - Activity timeline in the dashboard
 * - Usage analytics and monitoring
 * - Audit trail for security
 */

const LOG_KEY = 'cv_cloudwatch_logs';
const METRICS_KEY = 'cv_cloudwatch_metrics';
const MAX_LOGS = 200;

class CloudWatchService {
  constructor() {
    this.logGroupName = '/cloudvault/application';
  }

  /**
   * Log an event (PutLogEvents)
   * 
   * In AWS CloudWatch:
   *   const command = new PutLogEventsCommand({
   *     logGroupName: '/cloudvault/application',
   *     logStreamName: 'uploads',
   *     logEvents: [{ timestamp: Date.now(), message: JSON.stringify(event) }]
   *   });
   */
  log(action, details = {}) {
    const logs = this._getLogs();
    const logEntry = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2, 4),
      timestamp: new Date().toISOString(),
      action,
      details,
      level: details.level || 'INFO'
    };

    logs.unshift(logEntry); // Newest first

    // Keep only last MAX_LOGS entries (log rotation)
    if (logs.length > MAX_LOGS) {
      logs.length = MAX_LOGS;
    }

    localStorage.setItem(LOG_KEY, JSON.stringify(logs));
    return logEntry;
  }

  // Convenience methods matching log levels
  info(action, details = {}) {
    return this.log(action, { ...details, level: 'INFO' });
  }

  warn(action, details = {}) {
    return this.log(action, { ...details, level: 'WARN' });
  }

  error(action, details = {}) {
    return this.log(action, { ...details, level: 'ERROR' });
  }

  /**
   * Get recent activity logs
   * 
   * In AWS CloudWatch:
   *   const command = new GetLogEventsCommand({
   *     logGroupName: '/cloudvault/application',
   *     logStreamName: 'uploads',
   *     limit: count
   *   });
   */
  getRecentLogs(count = 20) {
    const logs = this._getLogs();
    return logs.slice(0, count);
  }

  /**
   * Get logs filtered by action type
   */
  getLogsByAction(action) {
    const logs = this._getLogs();
    return logs.filter(l => l.action === action);
  }

  /**
   * Record a metric (PutMetricData)
   * 
   * In AWS CloudWatch:
   *   const command = new PutMetricDataCommand({
   *     Namespace: 'CloudVault',
   *     MetricData: [{ MetricName: 'UploadCount', Value: 1, Unit: 'Count' }]
   *   });
   */
  recordMetric(metricName, value, unit = 'Count') {
    const metrics = JSON.parse(localStorage.getItem(METRICS_KEY) || '{}');
    
    if (!metrics[metricName]) {
      metrics[metricName] = [];
    }

    metrics[metricName].push({
      timestamp: new Date().toISOString(),
      value,
      unit
    });

    // Keep last 100 data points per metric
    if (metrics[metricName].length > 100) {
      metrics[metricName] = metrics[metricName].slice(-100);
    }

    localStorage.setItem(METRICS_KEY, JSON.stringify(metrics));
  }

  /**
   * Get upload activity for the last 7 days (for chart)
   */
  getUploadActivity() {
    const logs = this._getLogs();
    const uploadLogs = logs.filter(l => l.action === 'FILE_UPLOAD');
    const days = {};

    // Last 7 days
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const key = date.toLocaleDateString('en-US', { weekday: 'short' });
      days[key] = 0;
    }

    uploadLogs.forEach(log => {
      const date = new Date(log.timestamp);
      const key = date.toLocaleDateString('en-US', { weekday: 'short' });
      if (days[key] !== undefined) {
        days[key]++;
      }
    });

    return Object.entries(days).map(([day, count]) => ({ day, count }));
  }

  /**
   * Clear all logs
   */
  clearLogs() {
    localStorage.setItem(LOG_KEY, JSON.stringify([]));
    localStorage.setItem(METRICS_KEY, JSON.stringify({}));
  }

  // Private helpers
  _getLogs() {
    return JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
  }
}

const cloudWatchService = new CloudWatchService();
export default cloudWatchService;
