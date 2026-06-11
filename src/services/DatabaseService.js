/**
 * DatabaseService.js — Simulated AWS RDS (PostgreSQL) Database
 * 
 * In production, this would connect to PostgreSQL on AWS RDS:
 *   - Spring Boot: @Repository with JPA/Hibernate
 *   - Connection: jdbc:postgresql://cloudvault-db.xxxxx.rds.amazonaws.com:5432/cloudvault
 * 
 * This implementation uses localStorage to simulate relational database
 * operations (INSERT, SELECT, UPDATE, DELETE) with foreign key relationships.
 * 
 * Tables simulated:
 *   - files: File metadata (id, name, size, type, s3_key, folder_id, created_at)
 *   - folders: Folder structure (id, name, parent_id, created_at)
 *   - share_links: Shareable links (id, file_id, token, expires_at, created_at)
 */

const STORAGE_PREFIX = 'cv_db_';

class DatabaseService {
  constructor() {
    this.tables = {
      files: `${STORAGE_PREFIX}files`,
      folders: `${STORAGE_PREFIX}folders`,
      share_links: `${STORAGE_PREFIX}share_links`,
      users: `${STORAGE_PREFIX}users`
    };
    this._initializeTables();
  }

  /**
   * Initialize database tables if they don't exist
   * In PostgreSQL: CREATE TABLE IF NOT EXISTS ...
   */
  _initializeTables() {
    Object.values(this.tables).forEach(table => {
      if (!localStorage.getItem(table)) {
        localStorage.setItem(table, JSON.stringify([]));
      }
    });

    // Create default root folder if none exists
    const folders = this._getTable('folders');
    if (folders.length === 0) {
      this.insert('folders', {
        id: 'root',
        name: 'My Files',
        parentId: null,
        createdAt: new Date().toISOString()
      });
    }
  }

  // ============ CRUD Operations (mirrors SQL) ============

  /**
   * INSERT INTO table VALUES (...)
   * 
   * In Spring Boot JPA:
   *   @Repository
   *   public interface FileRepository extends JpaRepository<FileEntity, String> {}
   *   fileRepository.save(fileEntity);
   */
  insert(tableName, record) {
    const records = this._getTable(tableName);
    const newRecord = {
      ...record,
      id: record.id || this._generateId(),
      createdAt: record.createdAt || new Date().toISOString()
    };
    records.push(newRecord);
    this._saveTable(tableName, records);
    return newRecord;
  }

  /**
   * SELECT * FROM table WHERE id = ?
   * 
   * In Spring Boot JPA:
   *   fileRepository.findById(id);
   */
  findById(tableName, id) {
    const records = this._getTable(tableName);
    return records.find(r => r.id === id) || null;
  }

  /**
   * SELECT * FROM table WHERE conditions...
   * 
   * In Spring Boot JPA:
   *   @Query("SELECT f FROM FileEntity f WHERE f.folderId = :folderId")
   *   List<FileEntity> findByFolderId(@Param("folderId") String folderId);
   */
  findAll(tableName, filters = {}) {
    let records = this._getTable(tableName);
    
    Object.entries(filters).forEach(([key, value]) => {
      records = records.filter(r => r[key] === value);
    });

    return records;
  }

  /**
   * SELECT * FROM table (with sorting)
   * 
   * In PostgreSQL: SELECT * FROM files ORDER BY created_at DESC
   */
  findAllSorted(tableName, sortField = 'createdAt', order = 'DESC', filters = {}) {
    let records = this.findAll(tableName, filters);
    
    records.sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      if (order === 'ASC') return aVal > bVal ? 1 : -1;
      return aVal < bVal ? 1 : -1;
    });

    return records;
  }

  /**
   * UPDATE table SET ... WHERE id = ?
   * 
   * In Spring Boot JPA:
   *   FileEntity file = fileRepository.findById(id).orElseThrow();
   *   file.setName(newName);
   *   fileRepository.save(file);
   */
  update(tableName, id, updates) {
    const records = this._getTable(tableName);
    const index = records.findIndex(r => r.id === id);
    
    if (index === -1) return null;

    records[index] = {
      ...records[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    this._saveTable(tableName, records);
    return records[index];
  }

  /**
   * DELETE FROM table WHERE id = ?
   * 
   * In Spring Boot JPA:
   *   fileRepository.deleteById(id);
   */
  delete(tableName, id) {
    const records = this._getTable(tableName);
    const filtered = records.filter(r => r.id !== id);
    
    if (filtered.length === records.length) return false;

    this._saveTable(tableName, filtered);
    return true;
  }

  /**
   * DELETE FROM table WHERE conditions... (batch delete)
   * 
   * In PostgreSQL: DELETE FROM files WHERE folder_id = ?
   */
  deleteWhere(tableName, filters) {
    let records = this._getTable(tableName);
    const before = records.length;
    
    Object.entries(filters).forEach(([key, value]) => {
      records = records.filter(r => r[key] !== value);
    });

    this._saveTable(tableName, records);
    return before - records.length;
  }

  /**
   * SELECT COUNT(*) FROM table WHERE conditions...
   */
  count(tableName, filters = {}) {
    return this.findAll(tableName, filters).length;
  }

  /**
   * Aggregate query: Get storage stats grouped by file type
   * 
   * In PostgreSQL:
   *   SELECT type, COUNT(*) as count, SUM(size) as total_size
   *   FROM files
   *   GROUP BY type;
   */
  getStorageStats() {
    const files = this._getTable('files');
    const stats = {};

    files.forEach(file => {
      const category = this._categorizeFileType(file.type);
      if (!stats[category]) {
        stats[category] = { count: 0, totalSize: 0 };
      }
      stats[category].count++;
      stats[category].totalSize += file.size;
    });

    return {
      byCategory: stats,
      totalFiles: files.length,
      totalSize: files.reduce((sum, f) => sum + f.size, 0)
    };
  }

  /**
   * Search files by name (LIKE query)
   * 
   * In PostgreSQL: SELECT * FROM files WHERE name ILIKE '%query%'
   */
  searchFiles(query) {
    const files = this._getTable('files');
    const lowerQuery = query.toLowerCase();
    return files.filter(f => f.name.toLowerCase().includes(lowerQuery));
  }

  // ============ Private Helpers ============

  _getTable(tableName) {
    const key = this.tables[tableName] || `${STORAGE_PREFIX}${tableName}`;
    return JSON.parse(localStorage.getItem(key) || '[]');
  }

  _saveTable(tableName, data) {
    const key = this.tables[tableName] || `${STORAGE_PREFIX}${tableName}`;
    localStorage.setItem(key, JSON.stringify(data));
  }

  _generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
  }

  _categorizeFileType(mimeType) {
    if (!mimeType) return 'other';
    if (mimeType.startsWith('image/')) return 'images';
    if (mimeType.startsWith('video/')) return 'videos';
    if (mimeType.startsWith('audio/')) return 'audio';
    if (mimeType.includes('pdf') || mimeType.includes('document') || 
        mimeType.includes('text') || mimeType.includes('spreadsheet') ||
        mimeType.includes('presentation')) return 'documents';
    if (mimeType.includes('zip') || mimeType.includes('rar') || 
        mimeType.includes('tar') || mimeType.includes('gzip')) return 'archives';
    return 'other';
  }
}

// Singleton instance (like a Spring @Service bean)
const databaseService = new DatabaseService();
export default databaseService;
