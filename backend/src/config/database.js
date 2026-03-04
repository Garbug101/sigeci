// ============================================================
// SIGECI – Configuración del Pool de PostgreSQL
// Usa pg.Pool para conexiones reutilizables
// ============================================================
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

// Configuración del pool de conexiones
const pool = new Pool({
  host:     process.env.DB_HOST     || '127.0.0.1',
  port:     parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME     || 'sigeci_db',
  user:     process.env.DB_USER     || 'sigeci_user',
  password: process.env.DB_PASSWORD || '',

  // Pool settings
  max:             20,    // máximo de conexiones simultáneas
  idleTimeoutMillis: 30000, // cerrar conexiones inactivas después de 30s
  connectionTimeoutMillis: 2000, // timeout para obtener conexión del pool
});

// Evento de error en conexión inesperada
pool.on('error', (err) => {
  console.error('❌ Error inesperado en cliente PostgreSQL:', err);
  process.exit(-1);
});

// Función para probar la conexión al inicio
export async function testConnection() {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW() AS now, version() AS version');
    client.release();
    console.log('✅ Conectado a PostgreSQL:', result.rows[0].now);
    return true;
  } catch (err) {
    console.error('❌ Error conectando a PostgreSQL:', err.message);
    return false;
  }
}

// Exportar el pool para uso en los modelos
export default pool;
