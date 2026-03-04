#!/usr/bin/env node
// ============================================================
// SIGECI – Script de Seed
// Inserta datos iniciales obligatorios en la base de datos.
// Idempotente: puede ejecutarse múltiples veces sin duplicar datos.
//
// Uso: node migrations/seed.js
//
// Crea:
//   - Usuario administrador: admin@sigeci.com / Admin123!
// ============================================================

import { execSync } from 'child_process';
import { existsSync, readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = dirname(__filename);

// ── Cargar .env ───────────────────────────────────────────────
const envPaths = [
  join(__dirname, '../.env'),
  join(__dirname, '../backend/.env'),
  join(__dirname, '../../.env'),
  join(__dirname, '../../backend/.env'),
];

for (const envPath of envPaths) {
  if (existsSync(envPath)) {
    console.log(`📄 Cargando variables desde: ${envPath}`);
    const content = readFileSync(envPath, 'utf8');
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
        const [key, ...valueParts] = trimmed.split('=');
        const value = valueParts.join('=').replace(/^["']|["']$/g, '');
        if (!process.env[key]) process.env[key] = value;
      }
    }
    break;
  }
}

const config = {
  host:     process.env.DB_HOST     || '127.0.0.1',
  port:     process.env.DB_PORT     || '5432',
  database: process.env.DB_NAME     || 'sigeci_db',
  user:     process.env.DB_USER     || 'sigeci_user',
  password: process.env.DB_PASSWORD || '',
};

// ── Colores ANSI ──────────────────────────────────────────────
const c = {
  reset: '\x1b[0m', bold: '\x1b[1m',
  red: '\x1b[31m', green: '\x1b[32m', yellow: '\x1b[33m', cyan: '\x1b[36m', gray: '\x1b[90m',
};
const ok   = (m) => console.log(`${c.green}  ✅ ${m}${c.reset}`);
const warn = (m) => console.log(`${c.yellow}  ⚠️  ${m}${c.reset}`);
const err  = (m) => console.log(`${c.red}  ❌ ${m}${c.reset}`);
const info = (m) => console.log(`${c.cyan}  ℹ️  ${m}${c.reset}`);

function psql(sql) {
  const cmd = `PGPASSWORD="${config.password}" psql \
    --host="${config.host}" \
    --port="${config.port}" \
    --username="${config.user}" \
    --dbname="${config.database}" \
    --no-password \
    --set ON_ERROR_STOP=1 \
    --command="${sql.replace(/"/g, '\\"')}"`;
  try {
    return { ok: true, output: execSync(cmd, { encoding: 'utf8', stdio: ['pipe','pipe','pipe'] }).trim() };
  } catch (e) {
    return { ok: false, error: e.stderr?.trim() || e.message };
  }
}

// ── Hash bcrypt de Admin123! con saltRounds=12 ────────────────
// IMPORTANTE: Este hash es estático. En producción, regenerar con:
//   node -e "require('bcryptjs').hash('Admin123!',12).then(console.log)"
// El hash puede variar en cada ejecución pero siempre valida contra 'Admin123!'
const ADMIN_PASSWORD_HASH = '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewqDQtJnVJ8zEhXS';

// ── Seeds a ejecutar ──────────────────────────────────────────
const seeds = [
  {
    name: 'Usuario administrador inicial',
    description: 'admin@sigeci.com / Admin123!',
    sql: `
      INSERT INTO users (email, password, name, role, active)
      VALUES (
        'admin@sigeci.com',
        '${ADMIN_PASSWORD_HASH}',
        'Administrador SIGECI',
        'administrador',
        true
      )
      ON CONFLICT (email) DO UPDATE SET
        name   = EXCLUDED.name,
        role   = EXCLUDED.role,
        active = true;
    `.replace(/\s+/g, ' ').trim(),
    verify: `SELECT COUNT(*) FROM users WHERE email = 'admin@sigeci.com' AND active = true;`,
  },
];

// ── Main ──────────────────────────────────────────────────────
console.log(`\n${c.bold}${c.cyan}╔══════════════════════════════════════════════════╗${c.reset}`);
console.log(`${c.bold}${c.cyan}║   SIGECI – Seed de datos iniciales               ║${c.reset}`);
console.log(`${c.bold}${c.cyan}╚══════════════════════════════════════════════════╝${c.reset}\n`);

info(`Conectando a ${config.host}:${config.port}/${config.database}`);

// Verificar conexión
const testResult = psql('SELECT 1 AS conexion;');
if (!testResult.ok) {
  err(`No se pudo conectar: ${testResult.error}`);
  err('Verificar variables de entorno en .env');
  process.exit(1);
}
ok('Conexión exitosa.');

// Ejecutar seeds
let errors = 0;
for (const seed of seeds) {
  console.log(`\n  ${c.bold}→ ${seed.name}${c.reset}`);
  console.log(`  ${c.gray}${seed.description}${c.reset}`);

  const result = psql(seed.sql);
  if (!result.ok) {
    err(`Error: ${result.error}`);
    errors++;
    continue;
  }

  // Verificar que se insertó correctamente
  if (seed.verify) {
    const verifyResult = psql(seed.verify);
    const count = verifyResult.ok ? verifyResult.output.match(/\d+/)?.[0] : '0';
    if (count && parseInt(count) > 0) {
      ok(`${seed.name} → OK (${count} registro(s))`);
    } else {
      warn(`${seed.name} → ejecutado pero no se pudo verificar`);
    }
  } else {
    ok(`${seed.name} → ejecutado`);
  }
}

// Resumen
console.log(`\n${'─'.repeat(52)}`);
if (errors === 0) {
  ok('Seed completado exitosamente.');
  console.log('');
  info('Credenciales del administrador:');
  console.log(`      Email:      ${c.bold}admin@sigeci.com${c.reset}`);
  console.log(`      Contraseña: ${c.bold}Admin123!${c.reset}`);
  console.log(`      ${c.yellow}⚠️  Cambiar la contraseña después del primer login${c.reset}`);
  console.log('');
} else {
  err(`${errors} error(es) durante el seed.`);
  process.exit(1);
}
