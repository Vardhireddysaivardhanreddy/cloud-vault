/**
 * constants.js — Application configuration and file type definitions
 */

// Storage quota (100MB for demo)
export const STORAGE_QUOTA = 100 * 1024 * 1024;

// Maximum file size for single upload (50MB)
export const MAX_FILE_SIZE = 50 * 1024 * 1024;

// Share link expiry options
export const SHARE_EXPIRY_OPTIONS = [
  { label: '1 Hour', value: 3600 },
  { label: '6 Hours', value: 21600 },
  { label: '24 Hours', value: 86400 },
  { label: '7 Days', value: 604800 },
  { label: '30 Days', value: 2592000 }
];

// File type configuration with icons and colors
export const FILE_TYPES = {
  images: {
    label: 'Images',
    color: '#f472b6',
    bgColor: 'rgba(244, 114, 182, 0.15)',
    extensions: ['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'bmp', 'ico']
  },
  videos: {
    label: 'Videos',
    color: '#a78bfa',
    bgColor: 'rgba(167, 139, 250, 0.15)',
    extensions: ['mp4', 'webm', 'avi', 'mov', 'mkv', 'flv']
  },
  audio: {
    label: 'Audio',
    color: '#34d399',
    bgColor: 'rgba(52, 211, 153, 0.15)',
    extensions: ['mp3', 'wav', 'ogg', 'flac', 'aac']
  },
  documents: {
    label: 'Documents',
    color: '#60a5fa',
    bgColor: 'rgba(96, 165, 250, 0.15)',
    extensions: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'rtf']
  },
  archives: {
    label: 'Archives',
    color: '#fbbf24',
    bgColor: 'rgba(251, 191, 36, 0.15)',
    extensions: ['zip', 'rar', 'tar', 'gz', '7z']
  },
  code: {
    label: 'Code',
    color: '#06b6d4',
    bgColor: 'rgba(6, 182, 212, 0.15)',
    extensions: ['js', 'jsx', 'ts', 'tsx', 'py', 'java', 'html', 'css', 'json', 'xml', 'sql', 'sh']
  },
  other: {
    label: 'Other',
    color: '#9ca3af',
    bgColor: 'rgba(156, 163, 175, 0.15)',
    extensions: []
  }
};

/**
 * Get file category from filename or MIME type
 */
export function getFileCategory(filename) {
  const ext = filename.split('.').pop().toLowerCase();
  
  for (const [category, config] of Object.entries(FILE_TYPES)) {
    if (config.extensions.includes(ext)) {
      return category;
    }
  }
  return 'other';
}

/**
 * Get file icon emoji based on extension
 */
export function getFileIcon(filename) {
  const category = getFileCategory(filename);
  const iconMap = {
    images: '🖼️',
    videos: '🎬',
    audio: '🎵',
    documents: '📄',
    archives: '📦',
    code: '💻',
    other: '📎'
  };
  return iconMap[category] || '📎';
}

// Activity action labels
export const ACTION_LABELS = {
  FILE_UPLOAD: 'Uploaded file',
  FILE_DOWNLOAD: 'Downloaded file',
  FILE_DELETE: 'Deleted file',
  FILE_RENAME: 'Renamed file',
  FOLDER_CREATE: 'Created folder',
  FOLDER_DELETE: 'Deleted folder',
  SHARE_CREATE: 'Created share link',
  SHARE_REVOKE: 'Revoked share link',
  USER_LOGIN: 'Logged in',
  USER_REGISTER: 'Account created',
  USER_LOGOUT: 'Logged out'
};
