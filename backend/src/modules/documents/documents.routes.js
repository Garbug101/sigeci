import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { authMiddleware } from '../../middlewares/authMiddleware.js';
import { requireRole } from '../../middlewares/roleMiddleware.js';
import { DocumentsController } from './documents.controller.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const router = express.Router();
const DOCS_DIR = path.join(__dirname, '../../../uploads/documents');
if (!fs.existsSync(DOCS_DIR)) fs.mkdirSync(DOCS_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, DOCS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const ALLOWED = ['image/jpeg','image/png','image/webp','image/gif',
    'application/pdf','application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
  ALLOWED.includes(file.mimetype) ? cb(null, true) : cb(new Error('Formato no permitido'));
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 20 * 1024 * 1024 } });
const canAccess = [authMiddleware, requireRole('administrador','administrativo','profesional','enfermero')];
const canAdmin  = [authMiddleware, requireRole('administrador','administrativo')];

// Carpetas
router.get('/employee/:entityId/folders',  ...canAccess, DocumentsController.getFolders);
router.get('/person/:entityId/folders',    ...canAccess, DocumentsController.getFolders);
router.post('/employee/:entityId/folders', ...canAdmin,  DocumentsController.createFolder);
router.post('/person/:entityId/folders',   ...canAdmin,  DocumentsController.createFolder);
router.put('/folders/:folderId',           ...canAdmin,  DocumentsController.renameFolder);
router.delete('/folders/:folderId',        ...canAdmin,  DocumentsController.deleteFolder);

// Documentos
router.get('/employee/:entityId', ...canAccess, DocumentsController.getByEmployee);
router.get('/person/:entityId',   ...canAccess, DocumentsController.getByPerson);
router.post('/employee/:entityId', ...canAdmin, upload.single('document'), DocumentsController.uploadForEmployee);
router.post('/person/:entityId',   ...canAdmin, upload.single('document'), DocumentsController.uploadForPerson);
router.delete('/:id',              ...canAdmin, DocumentsController.deleteDocument);

export default router;