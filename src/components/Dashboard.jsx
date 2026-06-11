import React, { useState, useCallback } from 'react';
import {
  FolderOpen, HardDrive, Clock, Star, Trash2,
  Grid3X3, List, Plus, ChevronRight, Home, Upload
} from 'lucide-react';
import databaseService from '../services/DatabaseService';
import s3Service from '../services/S3Service';
import cloudWatchService from '../services/CloudWatchService';
import { formatFileSize } from '../utils/formatters';
import { STORAGE_QUOTA } from '../utils/constants';
import FileUpload from './FileUpload';
import FileCard from './FileCard';
import ShareModal from './ShareModal';
import PreviewModal from './PreviewModal';
import StorageStats from './StorageStats';
import { showToast } from './Toast';

export default function Dashboard({ searchQuery }) {
  const [currentFolderId, setCurrentFolderId] = useState('root');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [sortBy, setSortBy] = useState('createdAt');
  const [showUpload, setShowUpload] = useState(false);
  const [activeView, setActiveView] = useState('files'); // 'files' or 'stats'
  const [shareFile, setShareFile] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);

  const refresh = useCallback(() => setRefreshKey(k => k + 1), []);

  // ========= DATA QUERIES (simulating PostgreSQL) =========

  // Get files in current folder
  let files = databaseService.findAllSorted('files', sortBy, 'DESC', { folderId: currentFolderId });

  // Apply search filter
  if (searchQuery) {
    files = databaseService.searchFiles(searchQuery);
  }

  // Get folders in current folder
  const folders = databaseService.findAll('folders', { parentId: currentFolderId });

  // Get current folder info
  const currentFolder = databaseService.findById('folders', currentFolderId);

  // Build breadcrumb path
  const breadcrumbs = [];
  let tempFolder = currentFolder;
  while (tempFolder) {
    breadcrumbs.unshift(tempFolder);
    tempFolder = tempFolder.parentId ? databaseService.findById('folders', tempFolder.parentId) : null;
  }

  // Get storage stats
  const storageStats = databaseService.getStorageStats();
  const usedPercentage = Math.min((storageStats.totalSize / STORAGE_QUOTA) * 100, 100);

  // Count all files for sidebar
  const totalFiles = databaseService.count('files');
  const totalFolders = databaseService.count('folders') - 1; // Exclude root

  // ========= HANDLERS =========

  const handleCreateFolder = () => {
    if (!newFolderName.trim()) return;

    databaseService.insert('folders', {
      name: newFolderName.trim(),
      parentId: currentFolderId
    });

    cloudWatchService.info('FOLDER_CREATE', { folderName: newFolderName.trim() });
    showToast(`Folder "${newFolderName.trim()}" created`, 'success');
    setNewFolderName('');
    setCreatingFolder(false);
    refresh();
  };

  const handleDeleteFile = async (file) => {
    try {
      // Delete from S3
      await s3Service.deleteObject(file.s3Key);
      // Delete metadata from database
      databaseService.delete('files', file.id);
      // Delete associated share links
      databaseService.deleteWhere('share_links', { fileId: file.id });

      cloudWatchService.info('FILE_DELETE', { fileName: file.name, fileSize: file.size });
      showToast(`"${file.name}" deleted`, 'info');
      refresh();
    } catch (err) {
      showToast('Failed to delete file', 'error');
    }
  };

  const handleDownloadFile = async (file) => {
    try {
      const obj = await s3Service.getObject(file.s3Key);
      const url = URL.createObjectURL(obj.Body);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      a.click();
      URL.revokeObjectURL(url);

      cloudWatchService.info('FILE_DOWNLOAD', { fileName: file.name });
      showToast(`Downloading "${file.name}"`, 'info');
    } catch (err) {
      showToast('Failed to download file', 'error');
    }
  };

  const handleRenameFile = (fileId, newName) => {
    databaseService.update('files', fileId, { name: newName });
    cloudWatchService.info('FILE_RENAME', { newName });
    showToast('File renamed', 'success');
    refresh();
  };

  const handleDeleteFolder = (folder) => {
    // Delete all files in folder from S3 and DB
    const filesInFolder = databaseService.findAll('files', { folderId: folder.id });
    filesInFolder.forEach(async (file) => {
      try { await s3Service.deleteObject(file.s3Key); } catch (e) {}
      databaseService.delete('files', file.id);
    });
    // Delete subfolder entries
    databaseService.delete('folders', folder.id);
    cloudWatchService.info('FOLDER_DELETE', { folderName: folder.name });
    showToast(`Folder "${folder.name}" deleted`, 'info');
    refresh();
  };

  const navigateToFolder = (folderId) => {
    setCurrentFolderId(folderId);
    setShowUpload(false);
  };

  // ========= RENDER =========

  return (
    <div className="main-content">
      {/* ===== SIDEBAR ===== */}
      <aside className="sidebar">
        <div>
          <div className="sidebar-section-title">Navigation</div>
          <nav className="sidebar-nav">
            <button
              className={`sidebar-nav-item ${activeView === 'files' && currentFolderId === 'root' ? 'active' : ''}`}
              onClick={() => { setActiveView('files'); navigateToFolder('root'); }}
              id="nav-all-files"
            >
              <HardDrive className="icon" size={18} />
              All Files
              <span className="count">{totalFiles}</span>
            </button>
            <button
              className={`sidebar-nav-item ${activeView === 'stats' ? 'active' : ''}`}
              onClick={() => setActiveView('stats')}
              id="nav-stats"
            >
              <Clock className="icon" size={18} />
              Analytics
            </button>
          </nav>
        </div>

        <div>
          <div className="sidebar-section-title">Folders</div>
          <nav className="sidebar-nav">
            {databaseService.findAll('folders', { parentId: 'root' }).map(folder => (
              <button
                key={folder.id}
                className={`sidebar-nav-item ${currentFolderId === folder.id ? 'active' : ''}`}
                onClick={() => { setActiveView('files'); navigateToFolder(folder.id); }}
              >
                <FolderOpen className="icon" size={18} />
                {folder.name}
                <span className="count">
                  {databaseService.count('files', { folderId: folder.id })}
                </span>
              </button>
            ))}
          </nav>

          {creatingFolder ? (
            <div style={{ marginTop: 8, display: 'flex', gap: 6 }}>
              <input
                className="rename-input"
                placeholder="Folder name"
                value={newFolderName}
                onChange={e => setNewFolderName(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') handleCreateFolder();
                  if (e.key === 'Escape') setCreatingFolder(false);
                }}
                autoFocus
              />
            </div>
          ) : (
            <button
              className="new-folder-btn"
              onClick={() => setCreatingFolder(true)}
              style={{ marginTop: 8 }}
              id="new-folder-btn"
            >
              <Plus size={16} />
              New Folder
            </button>
          )}
        </div>

        {/* Storage Widget */}
        <div className="storage-widget glass">
          <div className="storage-header">
            <span className="storage-label">Storage</span>
            <span className="storage-percentage">{usedPercentage.toFixed(1)}%</span>
          </div>
          <div className="storage-bar">
            <div className="storage-bar-fill" style={{ width: `${usedPercentage}%` }} />
          </div>
          <div className="storage-info">
            {formatFileSize(storageStats.totalSize)} of {formatFileSize(STORAGE_QUOTA)} used
          </div>
        </div>
      </aside>

      {/* ===== FILE AREA ===== */}
      <main className="file-area">
        {activeView === 'stats' ? (
          <>
            <div className="file-area-header">
              <h2 className="file-area-title">Analytics Dashboard</h2>
            </div>
            <StorageStats storageStats={storageStats} totalStorage={STORAGE_QUOTA} />
          </>
        ) : (
          <>
            {/* Breadcrumbs */}
            {breadcrumbs.length > 0 && (
              <div className="breadcrumbs">
                {breadcrumbs.map((crumb, i) => (
                  <React.Fragment key={crumb.id}>
                    {i > 0 && <ChevronRight className="breadcrumb-separator" size={14} />}
                    <button
                      className={`breadcrumb-item ${i === breadcrumbs.length - 1 ? 'current' : 'clickable'}`}
                      onClick={() => i < breadcrumbs.length - 1 && navigateToFolder(crumb.id)}
                    >
                      {i === 0 && <Home size={14} />}
                      {crumb.name}
                    </button>
                  </React.Fragment>
                ))}
              </div>
            )}

            {/* Header */}
            <div className="file-area-header">
              <h2 className="file-area-title">
                {searchQuery ? `Search: "${searchQuery}"` : (currentFolder?.name || 'My Files')}
              </h2>
              <div className="file-area-actions">
                <select
                  className="sort-dropdown"
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                  id="sort-dropdown"
                >
                  <option value="createdAt">Newest First</option>
                  <option value="name">Name A-Z</option>
                  <option value="size">Size</option>
                </select>

                <div className="view-toggle">
                  <button
                    className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                    onClick={() => setViewMode('grid')}
                    title="Grid view"
                  >
                    <Grid3X3 size={16} />
                  </button>
                  <button
                    className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
                    onClick={() => setViewMode('list')}
                    title="List view"
                  >
                    <List size={16} />
                  </button>
                </div>

                <button
                  className="upload-btn"
                  onClick={() => setShowUpload(!showUpload)}
                  id="upload-toggle-btn"
                >
                  <Upload size={16} />
                  Upload
                </button>
              </div>
            </div>

            {/* Upload Zone (toggled) */}
            {showUpload && (
              <FileUpload
                currentFolderId={currentFolderId}
                onUploadComplete={refresh}
              />
            )}

            {/* Folders */}
            {folders.length > 0 && (
              <div style={{ marginBottom: '1.5rem' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.75rem' }}>
                  Folders
                </div>
                <div className="files-grid">
                  {folders.map(folder => (
                    <div
                      key={folder.id}
                      className="folder-card glass"
                      onClick={() => navigateToFolder(folder.id)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <span className="folder-card-icon">📁</span>
                        <button
                          className="file-card-action-btn danger"
                          style={{ opacity: 0.5 }}
                          title="Delete folder"
                          onClick={e => { e.stopPropagation(); handleDeleteFolder(folder); }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                      <div className="folder-card-name">{folder.name}</div>
                      <div className="folder-card-count">
                        {databaseService.count('files', { folderId: folder.id })} files
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Files */}
            {files.length > 0 && (
              <div>
                {folders.length > 0 && (
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.75rem' }}>
                    Files
                  </div>
                )}
                <div className={viewMode === 'grid' ? 'files-grid' : 'files-list'}>
                  {files.map(file => (
                    <FileCard
                      key={file.id}
                      file={file}
                      viewMode={viewMode}
                      onPreview={setPreviewFile}
                      onShare={setShareFile}
                      onDelete={handleDeleteFile}
                      onRename={handleRenameFile}
                      onDownload={handleDownloadFile}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Empty State */}
            {files.length === 0 && folders.length === 0 && (
              <div className="empty-state">
                <div className="empty-state-icon">☁️</div>
                <h3 className="empty-state-title">
                  {searchQuery ? 'No files found' : 'No files yet'}
                </h3>
                <p className="empty-state-desc">
                  {searchQuery
                    ? 'Try a different search term'
                    : 'Upload your first file to get started with cloud storage'}
                </p>
                {!searchQuery && (
                  <button
                    className="btn btn-primary"
                    style={{ marginTop: '1.25rem' }}
                    onClick={() => setShowUpload(true)}
                  >
                    <Upload size={16} />
                    Upload Files
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* ===== MODALS ===== */}
      {shareFile && (
        <ShareModal file={shareFile} onClose={() => setShareFile(null)} />
      )}
      {previewFile && (
        <PreviewModal
          file={previewFile}
          onClose={() => setPreviewFile(null)}
          onShare={(f) => { setPreviewFile(null); setShareFile(f); }}
          onDownload={(f) => { handleDownloadFile(f); }}
        />
      )}
    </div>
  );
}
