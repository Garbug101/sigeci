import pool from '../../config/database.js';

export class DocumentsModel {

  // ── CARPETAS ──────────────────────────────────────────────

  static async getFolders(entityType, entityId) {
    const { rows } = await pool.query(
      `SELECT * FROM document_folders
       WHERE entity_type=$1 AND entity_id=$2 AND active=true
       ORDER BY name ASC`,
      [entityType, entityId]
    );
    return rows;
  }

  static async createFolder(entityType, entityId, name) {
    const { rows } = await pool.query(
      `INSERT INTO document_folders (entity_type, entity_id, name)
       VALUES ($1,$2,$3) RETURNING *`,
      [entityType, entityId, name]
    );
    return rows[0];
  }

  static async renameFolder(folderId, name) {
    const { rows } = await pool.query(
      `UPDATE document_folders SET name=$1, updated_at=NOW()
       WHERE id=$2 AND active=true RETURNING *`,
      [name, folderId]
    );
    return rows[0];
  }

  static async deleteFolder(folderId) {
    await pool.query(
      `UPDATE document_folders SET active=false, updated_at=NOW()
       WHERE id=$1`,
      [folderId]
    );
  }

  static async countDocumentsInFolder(folderId) {
    const { rows } = await pool.query(
      `SELECT COUNT(*) FROM documents
       WHERE folder_id=$1 AND active=true`,
      [folderId]
    );
    return parseInt(rows[0].count);
  }

  // ── DOCUMENTOS ────────────────────────────────────────────

  static async getByEntity(entityType, entityId, folderId = null) {
    const col = entityType === 'employee' ? 'employee_id' : 'person_id';
    const params = [entityId];
    let folderClause = 'AND folder_id IS NULL';
    if (folderId !== null) {
      params.push(folderId);
      folderClause = `AND folder_id=$${params.length}`;
    }
    const { rows } = await pool.query(
      `SELECT id, ${col} as entity_id, document_type, original_name,
              file_name, file_path, file_size, mime_type,
              preview_path, preview_ready, expiration_date,
              notes, folder_id, active, uploaded_at
       FROM documents
       WHERE ${col}=$1 AND active=true ${folderClause}
       ORDER BY uploaded_at DESC`,
      params
    );
    return rows;
  }

  static async create(data) {
    const col = data.entity_type === 'employee' ? 'employee_id' : 'person_id';
    const { rows } = await pool.query(
      `INSERT INTO documents
       (${col}, folder_id, document_type, original_name,
        file_name, file_path, file_size, mime_type,
        preview_path, preview_ready, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [
        data.entity_id,
        data.folder_id    || null,
        data.document_type,
        data.original_name,
        data.file_name,
        data.file_path,
        data.file_size    || null,
        data.mime_type    || null,
        data.preview_path || null,
        data.preview_ready || false,
        data.notes        || null,
      ]
    );
    return rows[0];
  }

  static async setPreview(id, previewPath) {
    await pool.query(
      `UPDATE documents SET preview_path=$1, preview_ready=true,
       updated_at=NOW() WHERE id=$2`,
      [previewPath, id]
    );
  }

  static async findById(id) {
    const { rows } = await pool.query(
      `SELECT * FROM documents WHERE id=$1 AND active=true`,
      [id]
    );
    return rows[0];
  }

  static async softDelete(id) {
    await pool.query(
      `UPDATE documents SET active=false, updated_at=NOW() WHERE id=$1`,
      [id]
    );
  }
}