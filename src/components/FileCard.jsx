import React, { useState } from 'react';
import { Download, Share2, Trash2, Edit3 } from 'lucide-react';
import { formatFileSize, formatRelativeTime } from '../utils/formatters';
import { getFileIcon, getFileCategory, FILE_TYPES } from '../utils/constants';

export default function FileCard({ file, viewMode, onPreview, onShare, onDelete, onRename, onDownload }) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState(file.name);

  const category = getFileCategory(file.name);
  const categoryConfig = FILE_TYPES[category];
  const icon = getFileIcon(file.name);

  const handleRename = (e) => {
    e.stopPropagation();
    if (newName.trim() && newName !== file.name) {
      onRename(file.id, newName.trim());
    }
    setIsRenaming(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleRename(e);
    if (e.key === 'Escape') { setIsRenaming(false); setNewName(file.name); }
  };

  // ========= LIST VIEW =========
  if (viewMode === 'list') {
    return (
      <div className="file-row" onClick={() => onPreview(file)} id={`file-row-${file.id}`}>
        <div
          className="file-row-icon"
          style={{ background: categoryConfig?.bgColor || 'rgba(156, 163, 175, 0.15)' }}
        >
          {icon}
        </div>
        <div className="file-row-info">
          {isRenaming ? (
            <input
              className="rename-input"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onBlur={handleRename}
              onKeyDown={handleKeyDown}
              autoFocus
              onClick={e => e.stopPropagation()}
            />
          ) : (
            <div className="file-row-name">{file.name}</div>
          )}
          <div className="file-row-detail">{category}</div>
        </div>
        <div className="file-row-size">{formatFileSize(file.size)}</div>
        <div className="file-row-date">{formatRelativeTime(file.createdAt)}</div>
        <div className="file-row-actions">
          <button
            className="file-card-action-btn"
            title="Download"
            onClick={e => { e.stopPropagation(); onDownload(file); }}
          >
            <Download size={14} />
          </button>
          <button
            className="file-card-action-btn"
            title="Share"
            onClick={e => { e.stopPropagation(); onShare(file); }}
          >
            <Share2 size={14} />
          </button>
          <button
            className="file-card-action-btn"
            title="Rename"
            onClick={e => { e.stopPropagation(); setIsRenaming(true); }}
          >
            <Edit3 size={14} />
          </button>
          <button
            className="file-card-action-btn danger"
            title="Delete"
            onClick={e => { e.stopPropagation(); onDelete(file); }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    );
  }

  // ========= GRID VIEW =========
  return (
    <div className="file-card glass" onClick={() => onPreview(file)} id={`file-card-${file.id}`}>
      <div className="file-card-preview">
        <div
          className="file-card-preview-bg"
          style={{ background: categoryConfig?.bgColor || 'rgba(156, 163, 175, 0.15)' }}
        />
        <span className="file-card-emoji">{icon}</span>

        <div className="file-card-actions">
          <button
            className="file-card-action-btn"
            title="Download"
            onClick={e => { e.stopPropagation(); onDownload(file); }}
          >
            <Download size={14} />
          </button>
          <button
            className="file-card-action-btn"
            title="Share"
            onClick={e => { e.stopPropagation(); onShare(file); }}
          >
            <Share2 size={14} />
          </button>
          <button
            className="file-card-action-btn"
            title="Rename"
            onClick={e => { e.stopPropagation(); setIsRenaming(true); }}
          >
            <Edit3 size={14} />
          </button>
          <button
            className="file-card-action-btn danger"
            title="Delete"
            onClick={e => { e.stopPropagation(); onDelete(file); }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <div className="file-card-info">
        {isRenaming ? (
          <input
            className="rename-input"
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onBlur={handleRename}
            onKeyDown={handleKeyDown}
            autoFocus
            onClick={e => e.stopPropagation()}
          />
        ) : (
          <div className="file-card-name" title={file.name}>{file.name}</div>
        )}
        <div className="file-card-meta">
          <span className="file-card-size">{formatFileSize(file.size)}</span>
          <span className="file-card-date">{formatRelativeTime(file.createdAt)}</span>
        </div>
      </div>
    </div>
  );
}
