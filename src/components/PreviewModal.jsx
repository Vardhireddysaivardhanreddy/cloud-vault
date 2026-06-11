import React, { useState, useEffect } from 'react';
import { X, Download, Share2, FileText } from 'lucide-react';
import s3Service from '../services/S3Service';
import { formatFileSize, formatDate } from '../utils/formatters';
import { getFileIcon, getFileCategory } from '../utils/constants';

export default function PreviewModal({ file, onClose, onShare, onDownload }) {
  const [previewUrl, setPreviewUrl] = useState(null);
  const [textContent, setTextContent] = useState(null);
  const [loading, setLoading] = useState(true);

  const category = getFileCategory(file.name);
  const isImage = category === 'images';
  const isText = file.type?.startsWith('text/') ||
    ['json', 'js', 'jsx', 'ts', 'tsx', 'py', 'java', 'html', 'css', 'sql', 'sh', 'xml', 'md', 'txt', 'csv']
      .includes(file.extension);
  const isVideo = category === 'videos';
  const isAudio = category === 'audio';

  useEffect(() => {
    const loadPreview = async () => {
      try {
        const obj = await s3Service.getObject(file.s3Key);

        if (isImage || isVideo || isAudio) {
          const url = URL.createObjectURL(obj.Body);
          setPreviewUrl(url);
        } else if (isText) {
          const text = await obj.Body.text();
          setTextContent(text.substring(0, 5000)); // Limit preview
        }
      } catch (err) {
        console.error('Preview failed:', err);
      }
      setLoading(false);
    };
    loadPreview();

    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [file.s3Key]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content preview-modal-content glass-elevated"
        onClick={e => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>{getFileIcon(file.name)}</span>
            {file.name}
          </h3>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              className="file-card-action-btn"
              title="Download"
              onClick={() => onDownload(file)}
            >
              <Download size={16} />
            </button>
            <button
              className="file-card-action-btn"
              title="Share"
              onClick={() => onShare(file)}
            >
              <Share2 size={16} />
            </button>
            <button className="modal-close" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          <div className="preview-container">
            {loading ? (
              <div style={{ color: 'var(--text-muted)', padding: '2rem' }}>Loading preview...</div>
            ) : isImage && previewUrl ? (
              <img src={previewUrl} alt={file.name} className="preview-image" />
            ) : isVideo && previewUrl ? (
              <video src={previewUrl} controls className="preview-image" />
            ) : isAudio && previewUrl ? (
              <audio src={previewUrl} controls style={{ width: '100%' }} />
            ) : isText && textContent !== null ? (
              <pre className="preview-text">{textContent}</pre>
            ) : (
              <div className="preview-unsupported">
                <div className="preview-unsupported-icon">{getFileIcon(file.name)}</div>
                <p style={{ color: 'var(--text-secondary)', marginBottom: 8 }}>
                  Preview not available for this file type
                </p>
                <button className="btn btn-primary btn-sm" onClick={() => onDownload(file)}>
                  <Download size={14} />
                  Download to view
                </button>
              </div>
            )}
          </div>

          <div className="preview-file-info">
            <div className="preview-info-item">
              <span className="preview-info-label">Size</span>
              <span className="preview-info-value">{formatFileSize(file.size)}</span>
            </div>
            <div className="preview-info-item">
              <span className="preview-info-label">Type</span>
              <span className="preview-info-value">{file.type || 'Unknown'}</span>
            </div>
            <div className="preview-info-item">
              <span className="preview-info-label">Uploaded</span>
              <span className="preview-info-value">{formatDate(file.createdAt)}</span>
            </div>
            <div className="preview-info-item">
              <span className="preview-info-label">S3 Key</span>
              <span className="preview-info-value" style={{ fontSize: '0.75rem', fontFamily: 'monospace', wordBreak: 'break-all' }}>
                {file.s3Key}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
