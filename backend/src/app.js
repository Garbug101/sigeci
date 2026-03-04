// ============================================================
// SIGECI – Configuración de la app Express
// ============================================================
import express    from 'express';
import cors       from 'cors';
import helmet     from 'helmet';
import morgan     from 'morgan';
import rateLimit  from 'express-rate-limit';
import dotenv     from 'dotenv';
import path       from 'path';
import { fileURLToPath } from 'url';

import { registerModules } from './modules/index.js';
import { errorHandler }    from './middlewares/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config();

const app = express();

// ── Seguridad ─────────────────────────────────────────────────
// Helmet con CSP permisivo para permitir imágenes del mismo servidor
app.set('trust proxy', 1);
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // permite cargar imágenes desde Nginx
  contentSecurityPolicy: false, // el frontend React maneja su propia CSP
}));

// ── CORS ─────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ── Rate Limiting ─────────────────────────────────────────────
app.use(rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 min
  max:      parseInt(process.env.RATE_LIMIT_MAX       || '200'),
  message:  { success: false, message: 'Demasiadas solicitudes. Intentá en unos minutos.' },
  standardHeaders: true,
  legacyHeaders:   false,
}));

// Rate limit estricto para login
app.use('/api/v1/auth/login', rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 10,                   // máximo 10 intentos de login por IP
  message: { success: false, message: 'Demasiados intentos de login. Esperá 15 minutos.' },
}));

// ── Body parsing ─────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Archivos estáticos — fotos subidas ────────────────────────
// Sirve /uploads/photos/xxx.jpg desde disco
// __dirname = backend/src/
// ../uploads = backend/uploads
const uploadsDir = path.join(__dirname, '../uploads');
app.use('/uploads', express.static(uploadsDir, {
  maxAge: '7d',
  etag:   true,
  setHeaders: (res) => {
    // Permitir que Nginx y el navegador accedan a las imágenes
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  },
}));

// ── Logging ───────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// ── Health check (sin autenticación) ─────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'SIGECI API funcionando correctamente',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

// ⭐ Registrar todos los módulos
registerModules(app);

// ── 404 para rutas no encontradas ────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Ruta no encontrada: ${req.method} ${req.path}`,
  });
});

// ── Middleware de errores (siempre al final) ──────────────────
app.use(errorHandler);

export default app;
