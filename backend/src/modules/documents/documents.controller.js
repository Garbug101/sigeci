import { DocumentsModel } from './documents.model.js';
import { DocumentsService } from './documents.service.js';

export class DocumentsController {

  // ── CARPETAS ──────────────────────────────────────────────

  static async getFolders(req, res, next) {
    try {
      const { entityId } = req.params;
      const entityType = req.path.includes('/employee/') ? 'employee' : 'person';
      const folders = await DocumentsModel.getFolders(entityType, parseInt(entityId));
      res.json({ success: true, data: folders });
    } catch (e) { next(e); }
  }

  static async createFolder(req, res, next) {
    try {
      const { entityId } = req.params;
      const entityType = req.path.includes('/employee/') ? 'employee' : 'person';
      const { name } = req.body;
      if (!name?.trim())
        return res.status(400).json({ success: false, message: 'Nombre requerido' });
      const folder = await DocumentsModel.createFolder(
        entityType, parseInt(entityId), name.trim()
      );
      res.status(201).json({ success: true, data: folder, message: 'Carpeta creada' });
    } catch (e) { next(e); }
  }

  static async renameFolder(req, res, next) {
    try {
      const { folderId } = req.params;
      const { name } = req.body;
      if (!name?.trim())
        return res.status(400).json({ success: false, message: 'Nombre requerido' });
      const folder = await DocumentsModel.renameFolder(parseInt(folderId), name.trim());
      if (!folder)
        return res.status(404).json({ success: false, message: 'Carpeta no encontrada' });
      res.json({ success: true, data: folder, message: 'Carpeta renombrada' });
    } catch (e) { next(e); }
  }

  static async deleteFolder(req, res, next) {
    try {
      const { folderId } = req.params;
      const count = await DocumentsModel.countDocumentsInFolder(parseInt(folderId));
      if (count > 0)
        return res.status(400).json({
          success: false,
          message: `La carpeta tiene ${count} archivo(s). Elimínelos primero.`
        });
      await DocumentsModel.deleteFolder(parseInt(folderId));
      res.json({ success: true, message: 'Carpeta eliminada' });
    } catch (e) { next(e); }
  }

  // ── DOCUMENTOS ────────────────────────────────────────────

  static async getByEmployee(req, res, next) {
    try {
      const { entityId } = req.params;
      const folderId = req.query.folder_id ? parseInt(req.query.folder_id) : null;
      const docs = await DocumentsModel.getByEntity('employee', parseInt(entityId), folderId);
      res.json({ success: true, data: docs });
    } catch (e) { next(e); }
  }

  static async getByPerson(req, res, next) {
    try {
      const { entityId } = req.params;
      const folderId = req.query.folder_id ? parseInt(req.query.folder_id) : null;
      const docs = await DocumentsModel.getByEntity('person', parseInt(entityId), folderId);
      res.json({ success: true, data: docs });
    } catch (e) { next(e); }
  }

  static async uploadForEmployee(req, res, next) {
    try {
      if (!req.file)
        return res.status(400).json({ success: false, message: 'No se recibió archivo' });
      const { entityId } = req.params;
      const { document_type, notes, folder_id } = req.body;
      const preview = await DocumentsService.generatePreview(req.file);
      const doc = await DocumentsModel.create({
        entity_type:   'employee',
        entity_id:     parseInt(entityId),
        folder_id:     folder_id ? parseInt(folder_id) : null,
        document_type: document_type || 'otro',
        original_name: req.file.originalname,
        file_name:     req.file.filename,
        file_path:     req.file.filename,
        file_size:     req.file.size,
        mime_type:     req.file.mimetype,
        preview_path:  preview?.previewPath  || null,
        preview_ready: preview?.previewReady || false,
        notes:         notes || null,
      });
      res.status(201).json({ success: true, data: doc, message: 'Documento subido' });
    } catch (e) { next(e); }
  }

  static async uploadForPerson(req, res, next) {
    try {
      if (!req.file)
        return res.status(400).json({ success: false, message: 'No se recibió archivo' });
      const { entityId } = req.params;
      const { document_type, notes, folder_id } = req.body;
      const preview = await DocumentsService.generatePreview(req.file);
      const doc = await DocumentsModel.create({
        entity_type:   'person',
        entity_id:     parseInt(entityId),
        folder_id:     folder_id ? parseInt(folder_id) : null,
        document_type: document_type || 'otro',
        original_name: req.file.originalname,
        file_name:     req.file.filename,
        file_path:     req.file.filename,
        file_size:     req.file.size,
        mime_type:     req.file.mimetype,
        preview_path:  preview?.previewPath  || null,
        preview_ready: preview?.previewReady || false,
        notes:         notes || null,
      });
      res.status(201).json({ success: true, data: doc, message: 'Documento subido' });
    } catch (e) { next(e); }
  }

  static async deleteDocument(req, res, next) {
    try {
      const { id } = req.params;
      const doc = await DocumentsModel.findById(parseInt(id));
      if (!doc)
        return res.status(404).json({ success: false, message: 'Documento no encontrado' });
      await DocumentsService.deleteFiles(doc);
      await DocumentsModel.softDelete(parseInt(id));
      res.json({ success: true, message: 'Documento eliminado' });
    } catch (e) { next(e); }
  }
}