import React from 'react';
import { formatFileSize } from '../utils/formatters';
import { FILE_TYPES } from '../utils/constants';
import cloudWatchService from '../services/CloudWatchService';
import { formatRelativeTime } from '../utils/formatters';
import { ACTION_LABELS } from '../utils/constants';

export default function StorageStats({ storageStats, totalStorage }) {
  const usedPercentage = totalStorage > 0
    ? Math.min((storageStats.totalSize / totalStorage) * 100, 100)
    : 0;

  const uploadActivity = cloudWatchService.getUploadActivity();
  const maxCount = Math.max(...uploadActivity.map(d => d.count), 1);

  const recentLogs = cloudWatchService.getRecentLogs(8);

  const getActivityDotClass = (action) => {
    if (action.includes('UPLOAD')) return 'upload';
    if (action.includes('DOWNLOAD')) return 'download';
    if (action.includes('DELETE')) return 'delete';
    if (action.includes('SHARE')) return 'share';
    if (action.includes('FOLDER')) return 'folder';
    return 'auth';
  };

  return (
    <>
      {/* Stats Grid */}
      <div className="stats-panel glass">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value" style={{ color: 'var(--primary)' }}>
              {storageStats.totalFiles}
            </div>
            <div className="stat-label">Total Files</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: 'var(--accent)' }}>
              {formatFileSize(storageStats.totalSize)}
            </div>
            <div className="stat-label">Used Storage</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: 'var(--success)' }}>
              {Object.keys(storageStats.byCategory).length}
            </div>
            <div className="stat-label">File Types</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: 'var(--warning)' }}>
              {usedPercentage.toFixed(1)}%
            </div>
            <div className="stat-label">Quota Used</div>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="stats-breakdown">
          {Object.entries(FILE_TYPES).map(([key, config]) => {
            const stats = storageStats.byCategory[key];
            if (!stats) return null;
            return (
              <div key={key} className="stats-category">
                <div className="stats-category-dot" style={{ background: config.color }} />
                <div className="stats-category-info">
                  <div className="stats-category-name">{config.label}</div>
                  <div className="stats-category-size">
                    {stats.count} file{stats.count !== 1 ? 's' : ''} · {formatFileSize(stats.totalSize)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Upload Activity Chart */}
        <div className="activity-chart">
          <div className="activity-chart-title">Upload Activity (7 Days)</div>
          <div className="chart-bars">
            {uploadActivity.map((item, i) => (
              <div key={i} className="chart-bar-wrapper">
                <div
                  className="chart-bar"
                  style={{ height: `${Math.max((item.count / maxCount) * 100, 3)}%` }}
                  title={`${item.count} uploads`}
                />
                <span className="chart-bar-label">{item.day}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity Log */}
      {recentLogs.length > 0 && (
        <div className="activity-log">
          <div className="activity-log-title">Recent Activity</div>
          <div className="activity-list">
            {recentLogs.map(log => (
              <div key={log.id} className="activity-item">
                <div className={`activity-dot ${getActivityDotClass(log.action)}`} />
                <span className="activity-text">
                  {ACTION_LABELS[log.action] || log.action}
                  {log.details.fileName && <strong> — {log.details.fileName}</strong>}
                </span>
                <span className="activity-time">{formatRelativeTime(log.timestamp)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
