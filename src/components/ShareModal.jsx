import React, { useState } from 'react';
import { X, Clock, Copy, Check, Link2, Trash2 } from 'lucide-react';
import databaseService from '../services/DatabaseService';
import cloudWatchService from '../services/CloudWatchService';
import { showToast } from './Toast';
import { SHARE_EXPIRY_OPTIONS } from '../utils/constants';
import { generateShareToken, formatTimeRemaining } from '../utils/formatters';

export default function ShareModal({ file, onClose }) {
  const [selectedExpiry, setSelectedExpiry] = useState(86400); // 24h default
  const [generatedLink, setGeneratedLink] = useState(null);
  const [copied, setCopied] = useState(false);

  // Get existing share links for this file
  const existingLinks = databaseService.findAll('share_links', { fileId: file.id })
    .filter(link => new Date(link.expiresAt) > new Date());

  const handleGenerate = () => {
    const token = generateShareToken();
    const expiresAt = new Date(Date.now() + selectedExpiry * 1000).toISOString();

    // In production: this would call S3Service.generatePresignedUrl()
    const shareLink = databaseService.insert('share_links', {
      fileId: file.id,
      fileName: file.name,
      token,
      expiresAt,
      createdAt: new Date().toISOString()
    });

    const link = `${window.location.origin}/share/${token}`;
    setGeneratedLink({ ...shareLink, url: link });

    cloudWatchService.info('SHARE_CREATE', {
      fileName: file.name,
      expirySeconds: selectedExpiry,
      token
    });

    showToast('Share link created', 'success');
  };

  const handleCopy = () => {
    if (generatedLink) {
      navigator.clipboard.writeText(generatedLink.url).then(() => {
        setCopied(true);
        showToast('Link copied to clipboard', 'info');
        setTimeout(() => setCopied(false), 2000);
      });
    }
  };

  const handleRevoke = (linkId) => {
    databaseService.delete('share_links', linkId);
    cloudWatchService.info('SHARE_REVOKE', { fileId: file.id });
    showToast('Share link revoked', 'warning');
    // Force re-render
    if (generatedLink?.id === linkId) setGeneratedLink(null);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content glass-elevated" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">
            <Link2 size={18} style={{ marginRight: 8, color: 'var(--primary)' }} />
            Share "{file.name}"
          </h3>
          <button className="modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="share-option">
            <span className="share-expiry-label">Link expires in:</span>
            <div className="share-expiry-options">
              {SHARE_EXPIRY_OPTIONS.map(option => (
                <button
                  key={option.value}
                  className={`share-expiry-btn ${selectedExpiry === option.value ? 'active' : ''}`}
                  onClick={() => setSelectedExpiry(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginTop: 16 }}>
            <button className="btn btn-primary" onClick={handleGenerate} style={{ width: '100%' }}>
              <Link2 size={16} />
              Generate Pre-signed URL
            </button>
          </div>

          {generatedLink && (
            <div className="share-link-box">
              <div className="share-link-url">
                <input value={generatedLink.url} readOnly />
                <button
                  className={`copy-btn ${copied ? 'copied' : ''}`}
                  onClick={handleCopy}
                >
                  {copied ? <><Check size={14} /> Copied</> : <><Copy size={14} /> Copy</>}
                </button>
              </div>
              <div className="share-link-expiry">
                <Clock size={12} />
                {formatTimeRemaining(generatedLink.expiresAt)}
              </div>
            </div>
          )}

          {existingLinks.length > 0 && (
            <div className="active-shares">
              <div className="active-shares-title">Active Share Links ({existingLinks.length})</div>
              {existingLinks.map(link => (
                <div key={link.id} className="share-item">
                  <div className="share-item-info">
                    <div style={{ fontSize: '0.82rem', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                      ...{link.token}
                    </div>
                    <div className="share-item-expiry">
                      <Clock size={10} style={{ marginRight: 4 }} />
                      {formatTimeRemaining(link.expiresAt)}
                    </div>
                  </div>
                  <button
                    className="share-revoke-btn"
                    onClick={() => handleRevoke(link.id)}
                  >
                    <Trash2 size={12} style={{ marginRight: 4 }} />
                    Revoke
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
