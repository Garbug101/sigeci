#!/usr/bin/env node
// ============================================================
// SIGECI – Script de Migraciones
// Ejecuta los archivos SQL en orden numérico contra PostgreSQL
//
// Uso:
//   node migrations/migrate.js              → ejecuta todas las pendientes
//   node migrations/migrate.js --dry-run    → muestra qué se ejecutaría
//   node migrations/migrate.js --reset      → PELIGROSO: borra y recrea todo
//
// Variables de entorno necesarias (en .env o exportadas):
//   DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
// ============================================================

import { execSync } from 'child_process';
import { readdirSync, readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = dirname(__filename);

// ── Cargar variables de entorno desde .env ────────────────────
// Si existe un .env en el directorio del backend o raíz del proyecto
const envPaths = [
  join(__dirname, '../.env'),
  join(__dirname, '../backend/.env'),
  join(__dirname, '../../.env'),
  join(__dirname, '../../backend/.env'),
];

for (const envPath of envPaths) {
  if (existsSync(envPath)) {
    console.log(`📄 Cargando variables desde: ${envPath}`);
    const envContent = readFileSync(envPath, 'utf8');
    for (const line of envContent.split('\n')) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
        const [key, ...valueParts] = trimmed.split('=');
        const value = valueParts.join('=').replace(/^["']|["']$/g, '');
        if (!process.env[key]) {
          process.env[key] = value;
        }
      }
    }
    break;
  }
}

// ── Configuración de conexión ─────────────────────────────────
const config = {
  host:     process.env.DB_HOST     || '127.0.0.1',
  port:     process.env.DB_PORT     || '5432',
  database: process.env.DB_NAME     || 'sigeci_db',
  user:     process.env.DB_USER     || 'sigeci_user',
  password: process.env.DB_PASSWORD || '',
};

// ── Argumentos de línea de comando ───────────────────────────
const args     = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');
const isReset  = args.includes('--reset');
const isHelp   = args.includes('--help') || args.includes('-h');

// ── Helper: imprimir con colores ANSI ────────────────────────
const c = {
  reset:  '\x1b[0m',
  bold:   '\x1b[1m',
  red:    '\x1b[31m',
  green:  '\x1b[32m',
  yellow: '\x1b[33m',
  blue:   '\x1b[34m',
  cyan:   '\x1b[36m',
  gray:   '\x1b[90m',
};

function log(msg, color = c.reset)  { console.log(`${color}${msg}${c.reset}`); }
function ok(msg)                    { log(`  ✅ ${msg}`, c.green); }
function warn(msg)                  { log(`  ⚠️  ${msg}`, c.yellow); }
function err(msg)                   { log(`  ❌ ${msg}`, c.red); }
function info(msg)                  { log(`  ℹ️  ${msg}`, c.cyan); }
function title(msg)                 { log(`\n${c.bold}${msg}${c.reset}`); }

// ── Construir comando psql base ───────────────────────────────
// PGPASSWORD evita el prompt interactivo de contraseña
function buildPsqlCmd(sql, dbName = config.database) {
  return `PGPASSWORD="${config.password}" psql \
    --host="${config.host}" \
    --port="${config.port}" \
    --username="${config.user}" \
    --dbname="${dbName}" \
    --no-password \
    --set ON_ERROR_STOP=1 \
    ${sql}`;
}

// ── Ejecutar comando con manejo de error ─────────────────────
function runCmd(cmd, label = '') {
  try {
    const output = execSync(cmd, {
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    return { ok: true, output: output.trim() };
  } catch (e) {
    return {
      ok: false,
      output: e.stdout?.trim() || '',
      error:  e.stderr?.trim() || e.message,
    };
  }
}

// ── Verificar que psql esté disponible ───────────────────────
function checkPsql() {
  const result = runCmd('psql --version');
  if (!result.ok) {
    err('psql no está instalado o no está en el PATH.');
    err('Instalar con: sudo apt install -y postgresql-client-16');
    process.exit(1);
  }
  log(`  ${c.gray}${result.output}${c.reset}`);
}

// ── Verificar conexión a PostgreSQL ──────────────────────────
function checkConnection() {
  const cmd = buildPsqlCmd(`--command="SELECT version()"`);
  const result = runCmd(cmd);
  if (!result.ok) {
    err('No se pudo conectar a PostgreSQL. Verificar:');
    err(`  Host:     ${config.host}:${config.port}`);
    err(`  Database: ${config.database}`);
    err(`  User:     ${config.user}`);
    err(`  Error:    ${result.error}`);
    err('');
    err('Sugerencias:');
    err('  1. Verificar que PostgreSQL esté corriendo: sudo systemctl status postgresql');
    err('  2. Verificar el archivo .env con las credenciales correctas');
    err('  3. Probar manualmente: psql -U sigeci_user -d sigeci_db -h 127.0.0.1');
    process.exit(1);
  }
  ok(`Conexión exitosa a ${config.host}:${config.port}/${config.database}`);
}

// ── Obtener archivos SQL de migraciones ──────────────────────
function getMigrationFiles() {
  const migrationsDir = __dirname;

  const files = readdirSync(migrationsDir)
    .filter(f => f.match(/^\d{3}_.*\.sql$/))    // solo archivos como 001_xxx.sql
    .sort();                                      // ordenar numéricamente por nombre

  return files.map(f => ({
    filename: f,
    path: join(migrationsDir, f),
    number: f.substring(0, 3),
    name: f.replace(/^\d{3}_/, '').replace(/\.sql$/, '').replace(/_/g, ' '),
  }));
}

// ── Crear tabla de control de migraciones ────────────────────
function createMigrationsTable() {
  const sql = `
    CREATE TABLE IF NOT EXISTS _migrations (
      id           SERIAL PRIMARY KEY,
      filename     VARCHAR(255) UNIQUE NOT NULL,
      executed_at  TIMESTAMP NOT NULL DEFAULT NOW(),
      checksum     VARCHAR(64)
    );
    COMMENT ON TABLE _migrations IS 'Control de migraciones ejecutadas por migrate.js';
  `;
  const cmd = buildPsqlCmd(`--command="${sql.replace(/"/g, '\\"').replace(/\n/g, ' ')}"`);
  const result = runCmd(cmd);
  if (!result.ok) {
    warn(`No se pudo crear la tabla _migrations: ${result.error}`);
    warn('Las migraciones se ejecutarán sin control de versión.');
    return false;
  }
  return true;
}

// ── Obtener migraciones ya ejecutadas ─────────────────────────
function getExecutedMigrations() {
  const cmd = buildPsqlCmd(`--command="SELECT filename FROM _migrations ORDER BY filename;" --tuples-only --no-align`);
  const result = runCmd(cmd);
  if (!result.ok) return new Set();
  return new Set(result.output.split('\n').map(l => l.trim()).filter(Boolean));
}

// ── Registrar migración ejecutada ─────────────────────────────
function registerMigration(filename) {
  const sql = `INSERT INTO _migrations (filename) VALUES ('${filename}') ON CONFLICT (filename) DO NOTHING;`;
  const cmd = buildPsqlCmd(`--command="${sql}"`);
  runCmd(cmd); // Si falla, no es crítico
}

// ── Ejecutar un archivo SQL ───────────────────────────────────
function runMigrationFile(filePath, filename) {
  const cmd = buildPsqlCmd(`--file="${filePath}"`);

  if (isDryRun) {
    info(`[DRY-RUN] Ejecutaría: ${filename}`);
    const content = readFileSync(filePath, 'utf8');
    const lines = content.split('\n').filter(l => !l.trim().startsWith('--') && l.trim()).length;
    info(`          ${lines} líneas de SQL (sin comentarios)`);
    return true;
  }

  const result = runCmd(cmd, filename);

  if (!result.ok) {
    err(`Error al ejecutar ${filename}:`);
    if (result.error) {
      result.error.split('\n').forEach(line => {
        if (line.trim()) err(`  ${line}`);
      });
    }
    return false;
  }

  // Mostrar resultado del SELECT final (ej: "Migración 001 ejecutada correctamente")
  if (result.output) {
    result.output.split('\n').forEach(line => {
      if (line.trim() && !line.includes('---') && !line.includes('(1 row)')) {
        log(`  ${c.gray}${line}${c.reset}`);
      }
    });
  }

  return true;
}

// ── RESET: borrar y recrear la base de datos ─────────────────
function performReset() {
  warn('⚠️  MODO RESET ACTIVADO');
  warn('Esto ELIMINARÁ y RECREARÁ la base de datos sigeci_db.');
  warn('TODOS LOS DATOS SE PERDERÁN.');
  warn('');
  warn('Para confirmar, ejecutar con: --reset --confirm');

  if (!args.includes('--confirm')) {
    err('Cancelado. Agregar --confirm para ejecutar el reset.');
    process.exit(1);
  }

  title('🔄 Ejecutando RESET de la base de datos...');

  // Conectarse a "postgres" para poder dropear sigeci_db
  const dropCmd = `PGPASSWORD="${config.password}" psql \
    --host="${config.host}" \
    --port="${config.port}" \
    --username="${config.user}" \
    --dbname="postgres" \
    --no-password \
    --command="DROP DATABASE IF EXISTS ${config.database}; CREATE DATABASE ${config.database};"`;

  const result = runCmd(dropCmd);
  if (!result.ok) {
    err(`Error al resetear la base de datos: ${result.error}`);
    process.exit(1);
  }

  ok('Base de datos recreada.');
}

// ────────────────────────────────────────────────────────────
// MAIN
// ────────────────────────────────────────────────────────────
async function main() {

  // Ayuda
  if (isHelp) {
    log(`
${c.bold}SIGECI – Script de Migraciones${c.reset}

Uso:
  ${c.cyan}node migrations/migrate.js${c.reset}                  Ejecuta migraciones pendientes
  ${c.cyan}node migrations/migrate.js --dry-run${c.reset}        Muestra qué se ejecutaría (sin cambios)
  ${c.cyan}node migrations/migrate.js --reset --confirm${c.reset} ⚠️  BORRA y recrea la DB
  ${c.cyan}node migrations/migrate.js --help${c.reset}           Muestra esta ayuda

Variables de entorno (.env):
  DB_HOST      Host de PostgreSQL (default: 127.0.0.1)
  DB_PORT      Puerto             (default: 5432)
  DB_NAME      Base de datos      (default: sigeci_db)
  DB_USER      Usuario            (default: sigeci_user)
  DB_PASSWORD  Contraseña         (requerida)

Archivos de migración: migrations/NNN_nombre.sql
  Los archivos deben empezar con 3 dígitos (ej: 001_create_users.sql)
  Se ejecutan en orden numérico ascendente.
`);
    process.exit(0);
  }

  // Banner
  log(`\n${c.bold}${c.blue}╔══════════════════════════════════════════════════╗${c.reset}`);
  log(`${c.bold}${c.blue}║   SIGECI – Sistema de Migraciones SQL            ║${c.reset}`);
  log(`${c.bold}${c.blue}╚══════════════════════════════════════════════════╝${c.reset}`);

  if (isDryRun) warn('Modo DRY-RUN: no se realizarán cambios en la base de datos.');

  // Verificar psql
  title('🔍 Verificando entorno...');
  checkPsql();

  // Reset si se pidió
  if (isReset) {
    performReset();
  }

  // Verificar conexión
  checkConnection();

  // Crear tabla de control
  const hasVersionControl = createMigrationsTable();
  const executedMigrations = hasVersionControl ? getExecutedMigrations() : new Set();

  // Obtener archivos de migración
  const migrationFiles = getMigrationFiles();

  if (migrationFiles.length === 0) {
    warn('No se encontraron archivos de migración en: ' + __dirname);
    warn('Los archivos deben tener el formato: 001_nombre_tabla.sql');
    process.exit(0);
  }

  title(`\n📋 Archivos de migración encontrados: ${migrationFiles.length}`);

  const pending = migrationFiles.filter(m => !executedMigrations.has(m.filename));
  const already = migrationFiles.filter(m => executedMigrations.has(m.filename));

  // Mostrar estado
  for (const m of already) {
    log(`  ${c.gray}✓ [${m.number}] ${m.name} (ya ejecutada)${c.reset}`);
  }
  for (const m of pending) {
    log(`  ${c.yellow}→ [${m.number}] ${m.name} (pendiente)${c.reset}`);
  }

  if (pending.length === 0) {
    log('');
    ok('Todas las migraciones ya fueron ejecutadas. Base de datos actualizada.');
    process.exit(0);
  }

  // Ejecutar migraciones pendientes
  title(`\n🚀 Ejecutando ${pending.length} migración(es) pendiente(s)...`);

  let successCount = 0;
  let errorCount   = 0;

  for (const migration of pending) {
    log(`\n  ${c.bold}[${migration.number}] ${migration.name}${c.reset}`);
    log(`  ${c.gray}Archivo: ${migration.filename}${c.reset}`);

    const success = runMigrationFile(migration.path, migration.filename);

    if (success) {
      if (!isDryRun) {
        registerMigration(migration.filename);
      }
      ok(`Migración ${migration.filename} completada.`);
      successCount++;
    } else {
      err(`Migración ${migration.filename} falló.`);
      errorCount++;

      // Detener ante el primer error (ON_ERROR_STOP=1 ya lo maneja a nivel SQL,
      // pero aquí lo manejamos a nivel de archivos)
      err('Abortando el resto de las migraciones por seguridad.');
      err('Corregir el error y volver a ejecutar npm run migrate.');
      break;
    }
  }

  // Resumen final
  log(`\n${c.bold}${'─'.repeat(52)}${c.reset}`);

  if (errorCount === 0) {
    ok(`${successCount} migración(es) ejecutada(s) exitosamente.`);
    if (!isDryRun && hasVersionControl) {
      ok('Estado registrado en tabla _migrations.');
    }
    log('');
  } else {
    err(`${successCount} exitosa(s), ${errorCount} con error(es).`);
    log('');
    process.exit(1);
  }
}

main().catch(e => {
  err(`Error inesperado: ${e.message}`);
  console.error(e);
  process.exit(1);
});
