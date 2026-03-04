// ============================================================
// SIGECI – Rutas de Upload de archivos
// POST /api/v1/upload/photo → sube foto y devuelve URL
// ============================================================
import express       from 'express';
import multer        from 'multer';
import path          from 'path';
import fs            from 'fs';
import { fileURLToPath } from 'url';
import { authMiddleware as authenticate } from '../../middlewares/authMiddleware.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const router    = express.Router();

// Carpeta donde se guardan las fotos
// __dirname = backend/src/modules/upload/
// ../../../  = backend/
// uploads/photos = backend/uploads/photos
const UPLOADS_DIR = path.join(__dirname, '../../../uploads/photos');

// Crear la carpeta si no existe
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Configuración de multer — guarda en disco con nombre único
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename:    (_req, file, cb) => {
    const ext      = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
    cb(null, safeName);
  },
});

const fileFilter = (_req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Solo se permiten imágenes JPG, PNG o WEBP'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB máximo
});

// ── POST /api/v1/upload/photo ─────────────────────────────────
router.post('/photo', authenticate, upload.single('photo'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No se recibió ningún archivo',
    });
  }

  // URL pública del archivo subido
  const photoUrl = `/uploads/photos/${req.file.filename}`;

  res.json({
    success:  true,
    message:  'Foto subida correctamente',
    data:     { url: photoUrl, filename: req.file.filename },
  });
});

// ── DELETE /api/v1/upload/photo/:filename ─────────────────────
router.delete('/photo/:filename', authenticate, (req, res) => {
  const { filename } = req.params;

  // Validar que el nombre no tenga path traversal
  if (filename.includes('/') || filename.includes('..')) {
    return res.status(400).json({ success: false, message: 'Nombre de archivo inválido' });
  }

  const filePath = path.join(UPLOADS_DIR, filename);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ success: false, message: 'Archivo no encontrado' });
  }

  fs.unlinkSync(filePath);
  res.json({ success: true, message: 'Foto eliminada correctamente' });
});

export default router;
