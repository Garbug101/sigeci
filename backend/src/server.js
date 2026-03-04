// ============================================================
// SIGECI – Punto de entrada del servidor Node.js
// Archivo: backend/src/server.js
// Iniciar: node src/server.js (desde /var/www/sigeci/backend/)
// ============================================================
import 'dotenv/config';
import app from './app.js';
import { testConnection } from './config/database.js';

const PORT = process.env.PORT || 3001;

async function startServer() {
  console.log('\n╔══════════════════════════════════════════════════╗');
  console.log('║   SIGECI – Sistema de Gestión Institucional      ║');
  console.log('║   Backend API v1.0                               ║');
  console.log('╚══════════════════════════════════════════════════╝\n');

  // 1. Verificar conexión a PostgreSQL
  console.log('🔌 Conectando a PostgreSQL...');
  const dbOk = await testConnection();

  if (!dbOk) {
    console.error('❌ No se pudo conectar a PostgreSQL.');
    console.error('   Verificar variables en .env:');
    console.error(`   DB_HOST=${process.env.DB_HOST}`);
    console.error(`   DB_PORT=${process.env.DB_PORT}`);
    console.error(`   DB_NAME=${process.env.DB_NAME}`);
    console.error(`   DB_USER=${process.env.DB_USER}`);
    console.error('   DB_PASSWORD=***');
    console.error('\n   Sugerencias:');
    console.error('   1. sudo systemctl status postgresql');
    console.error('   2. psql -U sigeci_user -d sigeci_db -h 127.0.0.1');
    process.exit(1);
  }

  // 2. Iniciar el servidor HTTP
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🚀 Servidor corriendo en http://0.0.0.0:${PORT}`);
    console.log(`   Ambiente: ${process.env.NODE_ENV || 'development'}`);
    console.log(`   CORS:     ${process.env.CORS_ORIGIN || 'http://localhost:5173'}`);
    console.log(`\n   Endpoints disponibles:`);
    console.log(`   GET  http://localhost:${PORT}/api/health`);
    console.log(`   POST http://localhost:${PORT}/api/v1/auth/login`);
    console.log(`   GET  http://localhost:${PORT}/api/v1/auth/me`);
    console.log(`   GET  http://localhost:${PORT}/api/v1/employees`);
    console.log(`   GET  http://localhost:${PORT}/api/v1/persons`);
    console.log('\n   Presionar Ctrl+C para detener.\n');
  });

  // 3. Manejo de señales para cierre limpio (importante para PM2)
  process.on('SIGTERM', () => {
    console.log('\n⚠️  SIGTERM recibido. Cerrando servidor...');
    process.exit(0);
  });

  process.on('SIGINT', () => {
    console.log('\n⚠️  SIGINT recibido. Cerrando servidor...');
    process.exit(0);
  });

  // 4. Capturar excepciones no manejadas
  process.on('uncaughtException', (err) => {
    console.error('❌ Excepción no manejada:', err);
    process.exit(1);
  });

  process.on('unhandledRejection', (reason) => {
    console.error('❌ Promise rechazada sin manejo:', reason);
    process.exit(1);
  });
}

startServer();
