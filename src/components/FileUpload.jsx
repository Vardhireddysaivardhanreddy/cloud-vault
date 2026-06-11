import React, { useRef, useState } from 'react';
import { Upload, FileUp } from 'lucide-react';
import s3Service from '../services/S3Service';
import databaseService from '../services/DatabaseService';
import cloudWatchService from '../services/CloudWatchService';
import { showToast } from './Toast';
import { MAX_FILE_SIZE } from '../utils/constants';
import { formatFileSize } from '../utils/formatters';

export default function FileUpload({ currentFolderId, onUploadComplete }) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingFile, setUploadingFile] = useState(null);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) uploadFiles(files);
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) uploadFiles(files);
    e.target.value = ''; // Reset input
  };

  const uploadFiles = async (files) => {
    for (const file of files) {
      // Validate file size
      if (file.size > MAX_FILE_SIZE) {
        showToast(`${file.name} exceeds 50MB limit`, 'error');
        continue;
      }

      setUploading(true);
      setUploadingFile(file.name);
      setUploadProgress(0);

      try {
        // Generate S3 key (folder-based path like S3 prefixes)
        const s3Key = `${currentFolderId}/${Date.now()}_${file.name}`;

        // Upload to S3 (IndexedDB)
        await s3Service.putObject(s3Key, file, (progress) => {
          setUploadProgress(progress);
        });

        // Store metadata in database (PostgreSQL)
        databaseService.insert('files', {
          name: file.name,
          size: file.size,
          type: file.type,
          s3Key,
          folderId: currentFolderId,
          extension: file.name.split('.').pop().toLowerCase()
        });

        // Log to CloudWatch
        cloudWatchService.info('FILE_UPLOAD', {
          fileName: file.name,
          fileSize: file.size,
          folderId: currentFolderId
        });

        showToast(`${file.name} uploaded successfully`, 'success');
      } catch (err) {
        cloudWatchService.error('FILE_UPLOAD', {
          fileName: file.name,
          error: err.message
        });
        showToast(`Failed to upload ${file.name}`, 'error');
      }
    }

    setUploading(false);
    setUploadingFile(null);
    setUploadProgress(0);
    onUploadComplete();
  };

  return (
    <>
      {/* Upload Progress */}
      {uploading && (
        <div className="upload-progress glass">
          <div className="upload-progress-header">
            <span className="upload-progress-filename">
              <FileUp size={16} style={{ color: 'var(--primary)' }} />
              {uploadingFile}
            </span>
            <span className="upload-progress-percent">{uploadProgress}%</span>
          </div>
          <div className="upload-progress-bar">
            <div
              className="upload-progress-bar-fill"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Drop Zone */}
      <div
        className={`upload-zone ${isDragOver ? 'drag-over' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        id="upload-zone"
      >
        <div className="upload-zone-content">
          <div className="upload-icon">
            <Upload size={24} />
          </div>
          <p className="upload-text">
            Drag & drop files here, or <strong>browse</strong>
          </p>
          <p className="upload-hint">
            Maximum file size: {formatFileSize(MAX_FILE_SIZE)}
          </p>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        style={{ display: 'none' }}
        onChange={handleFileSelect}
        id="file-upload-input"
      />
    </>
  );
}
