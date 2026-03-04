// ============================================================
// SIGECI – Guía de Instalación en servidor Linux Ubuntu 24.04
// Visible solo para administradores
// ============================================================
import { useState } from 'react';

type Section = 'overview' | 'nodejs' | 'postgresql' | 'project' | 'backend' | 'pm2' | 'nginx' | 'https' | 'firewall' | 'verify' | 'maintenance';

interface Step {
  id: Section;
  icon: string;
  title: string;
  subtitle: string;
}

const steps: Step[] = [
  { id: 'overview',    icon: '🗺️',  title: 'Resumen General',         subtitle: 'Arquitectura y requisitos' },
  { id: 'nodejs',      icon: '🟢',  title: 'Node.js 22',              subtitle: 'Instalación vía NodeSource' },
  { id: 'postgresql',  icon: '🐘',  title: 'PostgreSQL 16',           subtitle: 'Repositorio oficial PGDG' },
  { id: 'project',     icon: '📁',  title: 'Subir el Proyecto',       subtitle: 'Git clone o SCP' },
  { id: 'backend',     icon: '⚙️',  title: 'Configurar Backend',      subtitle: '.env, dependencias, migraciones' },
  { id: 'pm2',         icon: '🔄',  title: 'PM2 Process Manager',     subtitle: 'Mantener Node corriendo' },
  { id: 'nginx',       icon: '🌐',  title: 'Nginx',                   subtitle: 'Reverse proxy + archivos estáticos' },
  { id: 'https',       icon: '🔒',  title: 'HTTPS con Let\'s Encrypt', subtitle: 'Certbot SSL gratuito' },
  { id: 'firewall',    icon: '🛡️',  title: 'Firewall UFW',            subtitle: 'Reglas de seguridad' },
  { id: 'verify',      icon: '✅',  title: 'Verificación Final',      subtitle: 'Tests y diagnóstico' },
  { id: 'maintenance', icon: '🔧',  title: 'Mantenimiento',           subtitle: 'Comandos frecuentes' },
];

function CodeBlock({ code, lang = 'bash' }: { code: string; lang?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group my-3">
      <div className="flex items-center justify-between bg-gray-800 text-gray-400 px-4 py-1.5 rounded-t-xl text-xs">
        <span>{lang}</span>
        <button
          onClick={handleCopy}
          className="opacity-0 group-hover:opacity-100 transition-opacity hover:text-white text-xs flex items-center gap-1"
        >
          {copied ? '✅ Copiado!' : '📋 Copiar'}
        </button>
      </div>
      <pre className="bg-gray-900 text-gray-100 px-4 py-4 rounded-b-xl text-xs overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function Alert({ type, children }: { type: 'warning' | 'info' | 'success' | 'danger'; children: React.ReactNode }) {
  const styles = {
    warning: 'bg-yellow-50 border-yellow-300 text-yellow-900',
    info:    'bg-blue-50 border-blue-300 text-blue-900',
    success: 'bg-green-50 border-green-300 text-green-900',
    danger:  'bg-red-50 border-red-300 text-red-900',
  };
  const icons = { warning: '⚠️', info: 'ℹ️', success: '✅', danger: '🚨' };

  return (
    <div className={`flex gap-2 border rounded-xl px-4 py-3 text-sm my-3 ${styles[type]}`}>
      <span className="flex-shrink-0">{icons[type]}</span>
      <div>{children}</div>
    </div>
  );
}

function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="text-lg font-bold text-gray-900 mt-6 mb-3 flex items-center gap-2">{children}</h2>;
}

function H3({ children }: { children: React.ReactNode }) {
  return <h3 className="text-sm font-semibold text-gray-700 mt-4 mb-2 border-l-4 border-indigo-400 pl-3">{children}</h3>;
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-gray-600 leading-relaxed my-2">{children}</p>;
}

// ──────────────────────────────────────────────────────────────
// Contenido de cada sección
// ──────────────────────────────────────────────────────────────

function SectionOverview() {
  return (
    <div>
      <H2>🗺️ Arquitectura del Sistema</H2>
      <P>SIGECI se despliega en un único servidor Ubuntu 24.04 con todos los componentes instalados localmente (sin Docker).</P>

      <div className="bg-gray-900 text-gray-100 rounded-xl p-4 font-mono text-xs my-4 leading-loose">
        <p className="text-green-400">{'# ✅ Arquitectura ACTUAL (solo frontend)'}</p>
        <p>{'Internet'}</p>
        <p>{'    │  HTTPS :443'}</p>
        <p>{'    ▼'}</p>
        <p>{'┌─────────────────────────────────┐'}</p>
        <p>{'│   Nginx  (server + SSL)          │'}</p>
        <p>{'└─────────────────────────────────┘'}</p>
        <p>{'    │'}</p>
        <p>{'    ▼'}</p>
        <p>{'  /   →  /var/www/sigeci/dist/    ← React SPA'}</p>
        <p>{''}</p>
        <p className="text-yellow-400">{'# 🔮 Arquitectura FUTURA (con backend)'}</p>
        <p>{'Internet'}</p>
        <p>{'    │  HTTPS :443'}</p>
        <p>{'    ▼'}</p>
        <p>{'┌─────────────────────────────────┐'}</p>
        <p>{'│   Nginx  (reverse proxy + SSL)   │'}</p>
        <p>{'└────────────┬────────────────────┘'}</p>
        <p>{'    ┌────────┴──────────┐'}</p>
        <p>{'    ▼                   ▼'}</p>
        <p>{'  /   → /var/www/sigeci/dist/  (React)'}</p>
        <p>{'  /api/ → 127.0.0.1:3001      (Node.js via PM2)'}</p>
        <p>{'                    │'}</p>
        <p>{'                    ▼'}</p>
        <p>{'         PostgreSQL 16 (:5432 local)'}</p>
      </div>

      <H2>📋 Software a instalar</H2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-3">
        {[
          { name: 'Node.js 22', note: 'Para buildear el frontend en el servidor', color: 'bg-green-100 text-green-800', now: true },
          { name: 'Nginx', note: 'Sirve los archivos estáticos de React', color: 'bg-orange-100 text-orange-800', now: true },
          { name: 'Certbot', note: 'SSL gratuito con Let\'s Encrypt', color: 'bg-teal-100 text-teal-800', now: true },
          { name: 'UFW', note: 'Firewall del servidor', color: 'bg-red-100 text-red-800', now: true },
          { name: 'PostgreSQL 16', note: '(futuro) Base de datos del backend', color: 'bg-blue-100 text-blue-800', now: false },
          { name: 'PM2', note: '(futuro) Process manager para Node.js backend', color: 'bg-purple-100 text-purple-800', now: false },
        ].map((s) => (
          <div key={s.name} className={`flex items-center gap-3 p-3 rounded-xl border ${s.now ? 'bg-gray-50 border-gray-200' : 'bg-gray-50 border-dashed border-gray-300 opacity-60'}`}>
            <span className={`text-xs font-bold px-2 py-1 rounded-lg ${s.color}`}>{s.name}</span>
            <span className="text-xs text-gray-500">{s.note}</span>
            {s.now && <span className="ml-auto text-xs text-green-600 font-bold">✅ Ahora</span>}
          </div>
        ))}
      </div>
      <Alert type="info">
        Con el proyecto actual (solo frontend), <strong>no se necesita PostgreSQL ni PM2</strong>. Nginx sirve directamente los archivos HTML/JS/CSS generados por <code className="bg-blue-100 px-1 rounded">npm run build</code>.
      </Alert>

      <H2>✅ Requisitos previos</H2>
      <ul className="space-y-1 text-sm text-gray-600">
        <li>• Servidor Ubuntu 24.04 LTS con acceso SSH</li>
        <li>• Usuario con privilegios sudo</li>
        <li>• Dominio apuntando a la IP del servidor (para HTTPS)</li>
        <li>• Puertos 22, 80 y 443 accesibles desde internet</li>
        <li>• Mínimo: 1 GB RAM, 20 GB disco, 1 vCPU</li>
        <li>• Recomendado: 2 GB RAM, 40 GB disco, 2 vCPU</li>
      </ul>

      <H3>Preparación inicial del servidor</H3>
      <CodeBlock code={`# Conectarse al servidor
ssh usuario@ip-del-servidor

# Actualizar sistema operativo
sudo apt update && sudo apt upgrade -y

# Instalar dependencias base
sudo apt install -y curl git build-essential unzip wget \\
  gnupg ca-certificates lsb-release`} />
    </div>
  );
}

function SectionNodeJS() {
  return (
    <div>
      <H2>🟢 Instalar Node.js 22</H2>
      <Alert type="danger">
        <strong>IMPORTANTE:</strong> Ubuntu 24.04 instala Node.js 18 si usás <code className="bg-red-100 px-1 rounded">apt install nodejs</code> directamente. Para obtener la versión 22 hay que usar el repositorio oficial de NodeSource.
      </Alert>

      <H3>Opción A: NodeSource (recomendada)</H3>
      <CodeBlock code={`# 1. Descargar e instalar script de NodeSource para Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -

# 2. Instalar Node.js 22
sudo apt install -y nodejs

# 3. Verificar versiones instaladas
node --version   # debe mostrar: v22.x.x
npm --version    # debe mostrar: 10.x.x`} />

      <H3>Opción B: NVM (Node Version Manager)</H3>
      <P>Alternativa si necesitás manejar múltiples versiones de Node:</P>
      <CodeBlock code={`# Instalar NVM
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash

# Recargar el shell
source ~/.bashrc

# Instalar y usar Node.js 22
nvm install 22
nvm use 22
nvm alias default 22

# Verificar
node --version   # v22.x.x`} />

      <Alert type="info">
        Si usás NVM en producción con PM2, asegurate de agregar la ruta de NVM al PATH del sistema para que PM2 encuentre node. Consultá: <strong>pm2 startup</strong>.
      </Alert>
    </div>
  );
}

function SectionPostgreSQL() {
  return (
    <div>
      <H2>🐘 Instalar PostgreSQL 16</H2>
      <Alert type="warning">
        Ubuntu 24.04 puede traer PostgreSQL 16 desde sus repositorios, pero para garantizar la versión exacta y recibir actualizaciones antes, se usa el repositorio oficial de PostgreSQL (PGDG).
      </Alert>

      <H3>Paso 1 – Agregar repositorio oficial</H3>
      <CodeBlock code={`# Instalar clave GPG del repositorio
sudo install -d /usr/share/postgresql-common/pgdg

sudo curl -o /usr/share/postgresql-common/pgdg/apt.postgresql.org.asc \\
  --fail https://www.postgresql.org/media/keys/ACCC4CF8.asc

# Agregar repositorio PGDG
sudo sh -c 'echo "deb [signed-by=/usr/share/postgresql-common/pgdg/apt.postgresql.org.asc] \\
  https://apt.postgresql.org/pub/repos/apt $(lsb_release -cs)-pgdg main" \\
  > /etc/apt/sources.list.d/pgdg.list'

# Actualizar e instalar
sudo apt update
sudo apt install -y postgresql-16 postgresql-client-16`} />

      <H3>Paso 2 – Verificar instalación</H3>
      <CodeBlock code={`# Ver estado del servicio
sudo systemctl status postgresql

# Habilitar inicio automático al boot
sudo systemctl enable postgresql

# Verificar versión
psql --version
# ✅ Esperado: psql (PostgreSQL) 16.x`} />

      <H3>Paso 3 – Crear base de datos y usuario para SIGECI</H3>
      <CodeBlock code={`# Cambiar al usuario postgres del sistema
sudo -i -u postgres

# Abrir consola psql
psql`} />

      <CodeBlock lang="sql" code={`-- Dentro de psql:

-- Crear la base de datos
CREATE DATABASE sigeci_db;

-- Crear usuario con contraseña segura
CREATE USER sigeci_user WITH ENCRYPTED PASSWORD 'TuPasswordSegura123!';

-- Asignar privilegios
GRANT ALL PRIVILEGES ON DATABASE sigeci_db TO sigeci_user;
ALTER DATABASE sigeci_db OWNER TO sigeci_user;

-- Verificar
\\l    -- listar bases de datos
\\q    -- salir de psql`} />

      <CodeBlock code={`# Volver al usuario normal del sistema
exit`} />

      <H3>Paso 4 – Configurar autenticación local (si es necesario)</H3>
      <CodeBlock code={`# Editar pg_hba.conf
sudo nano /etc/postgresql/16/main/pg_hba.conf

# Buscar esta línea:
#   local   all   all   peer
# Cambiarla a:
#   local   all   all   scram-sha-256

# También asegurarse de que tenga:
#   host    all   all   127.0.0.1/32   scram-sha-256

# Guardar y reiniciar
sudo systemctl restart postgresql

# Probar conexión con contraseña
psql -U sigeci_user -d sigeci_db -h 127.0.0.1
# Ingresar la contraseña cuando la solicite`} />
    </div>
  );
}

function SectionProject() {
  return (
    <div>
      <H2>📁 Estructura real del proyecto descargado</H2>

      <Alert type="info">
        El proyecto descargado es <strong>solo el frontend</strong> (React + Vite + Tailwind). No tiene carpeta <code className="bg-blue-100 px-1 rounded">backend/</code> ni <code className="bg-blue-100 px-1 rounded">frontend/</code> separados. La estructura es la siguiente:
      </Alert>

      <CodeBlock lang="text" code={`# Estructura REAL del proyecto descargado:
/var/www/sigeci/          ← todo vive aquí
├── src/                  ← código fuente React
│   ├── modules/
│   ├── context/
│   ├── shared/
│   ├── store/
│   ├── App.tsx
│   └── main.tsx
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
└── dist/                 ← generado con npm run build (NO viene incluido)`} />

      <Alert type="warning">
        <strong>Importante:</strong> Nginx va a servir los archivos de <code className="bg-yellow-100 px-1 rounded">/var/www/sigeci/dist/</code> (no de <code className="bg-yellow-100 px-1 rounded">/var/www/sigeci/frontend/dist/</code>). Ajustar la configuración de Nginx en consecuencia.
      </Alert>

      <H3>Opción A: Subir archivos con SCP desde tu PC local</H3>
      <CodeBlock code={`# Desde tu PC local (no desde el servidor):

# Subir todo el proyecto
scp -r ./sigeci usuario@ip-del-servidor:/var/www/sigeci

# Con clave SSH
scp -i ~/.ssh/mi_clave.pem -r ./sigeci usuario@ip-del-servidor:/var/www/sigeci

# Dar permisos al usuario actual
sudo chown -R $USER:$USER /var/www/sigeci`} />

      <H3>Opción B: Clonar desde Git</H3>
      <CodeBlock code={`cd /var/www
sudo git clone https://github.com/tu-org/sigeci.git
sudo chown -R $USER:$USER /var/www/sigeci`} />

      <H3>Instalar dependencias y buildear el frontend</H3>
      <Alert type="info">
        Node.js 22 es necesario para el build. Asegurate de haberlo instalado antes (Paso 2).
      </Alert>
      <CodeBlock code={`# Ir al directorio del proyecto
cd /var/www/sigeci

# Instalar dependencias
npm install

# Generar el build de producción
npm run build

# Resultado: se crea la carpeta dist/
# /var/www/sigeci/dist/
# ├── index.html
# ├── assets/
# └── ...

# Verificar que se generó correctamente
ls -lh dist/`} />

      <Alert type="success">
        <strong>Alternativa (recomendada):</strong> Buildear en tu PC local y subir solo la carpeta <code className="bg-green-100 px-1 rounded">dist/</code> al servidor para ahorrar tiempo y recursos:
        <div className="mt-2 font-mono text-xs bg-green-100 rounded p-2">
          npm run build → scp -r dist/ usuario@servidor:/var/www/sigeci/dist/
        </div>
      </Alert>

      <H3>Permisos para Nginx</H3>
      <CodeBlock code={`# Dar permisos de lectura a Nginx sobre la carpeta dist/
sudo chown -R www-data:www-data /var/www/sigeci/dist
sudo chmod -R 755 /var/www/sigeci/dist

# Si el usuario es ubuntu (u otro):
sudo chown -R ubuntu:www-data /var/www/sigeci
sudo chmod -R 755 /var/www/sigeci/dist`} />
    </div>
  );
}

function SectionBackend() {
  return (
    <div>
      <H2>⚙️ Configurar el Backend</H2>

      <Alert type="info">
        <strong>Estado actual del proyecto:</strong> La versión descargada es <strong>solo frontend</strong> (React + Vite + Tailwind). No existe carpeta <code className="bg-blue-100 px-1 rounded">backend/</code> en el proyecto descargado. Esta sección es para cuando se integre el backend Node.js + Express + PostgreSQL. <strong>Por ahora, saltá directamente al Paso 8 (Nginx).</strong>
      </Alert>

      <Alert type="warning">
        <strong>¿Dónde vivirá el backend en el futuro?</strong><br/>
        El backend será un proyecto separado. La estructura recomendada en el servidor será:<br/>
        <code className="bg-yellow-100 px-1 rounded text-xs block mt-2">
          /var/www/sigeci/          ← frontend (este proyecto)<br/>
          /var/www/sigeci-backend/  ← backend Node.js (futuro)<br/>
          o bien un monorepo:<br/>
          /var/www/sigeci/frontend/ ← frontend<br/>
          /var/www/sigeci/backend/  ← backend
        </code>
      </Alert>

      <H3>Paso 1 – Crear el archivo .env</H3>
      <P>Una vez que tengas el código del backend, crear el archivo de entorno:</P>
      <CodeBlock code={`# Ir al directorio del backend (cuando exista)
# Ejemplo si está separado:
cd /var/www/sigeci-backend

# Ejemplo si está en el mismo repo:
# cd /var/www/sigeci/backend

# Crear .env a partir del ejemplo
cp .env.example .env

# Editar con nano
nano .env`} />

      <CodeBlock lang="env" code={`# ── Base de datos ────────────────────────
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=sigeci_db
DB_USER=sigeci_user
DB_PASSWORD=TuPasswordSegura123!

# ── JWT ──────────────────────────────────
JWT_SECRET=secreto_muy_largo_y_aleatorio_cambiar_en_produccion_min_64_chars
JWT_EXPIRES_IN=8h

# ── Servidor ─────────────────────────────
PORT=3001
NODE_ENV=production

# ── CORS ─────────────────────────────────
CORS_ORIGIN=https://tudominio.com

# ── Uploads ──────────────────────────────
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=20971520`} />

      <Alert type="warning">
        Cambiá el <strong>JWT_SECRET</strong> por una cadena aleatoria larga. Podés generarla con: <code className="bg-yellow-100 px-1 rounded">node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"</code>
      </Alert>

      <H3>Paso 2 – Instalar dependencias del backend</H3>
      <CodeBlock code={`# Ir al directorio del backend (ajustar ruta según tu estructura)
cd /var/www/sigeci-backend     # si es un repo separado
# ó
cd /var/www/sigeci/backend     # si es un monorepo

# Instalar solo dependencias de producción
npm install --omit=dev`} />

      <H3>Paso 3 – Ejecutar migraciones SQL</H3>
      <Alert type="success">
        Los archivos de migración ya están incluidos en el proyecto en la carpeta <code className="bg-green-100 px-1 rounded">migrations/</code> junto con el script runner <code className="bg-green-100 px-1 rounded">migrations/migrate.js</code>.
      </Alert>
      <CodeBlock lang="text" code={`# Archivos de migración incluidos en el proyecto:
migrations/
├── migrate.js          ← runner del script (node.js)
├── seed.js             ← datos iniciales (usuario admin)
├── .env.example        ← template de variables de entorno
├── 001_create_users.sql
├── 002_create_employees.sql
└── 003_create_persons.sql`} />

      <CodeBlock code={`# Opción A: Script automático (recomendada)
# Desde la raíz del proyecto (donde está el package.json):
npm run migrate

# Ver qué se ejecutaría sin hacer cambios (dry-run):
npm run migrate:dry

# Opciones del script:
node migrations/migrate.js              # ejecuta pendientes
node migrations/migrate.js --dry-run   # simula sin cambios
node migrations/migrate.js --help      # ayuda completa`} />

      <CodeBlock code={`# Opción B: Ejecutar archivos SQL manualmente (sin el script)
psql -U sigeci_user -d sigeci_db -h 127.0.0.1 \\
  -f migrations/001_create_users.sql

psql -U sigeci_user -d sigeci_db -h 127.0.0.1 \\
  -f migrations/002_create_employees.sql

psql -U sigeci_user -d sigeci_db -h 127.0.0.1 \\
  -f migrations/003_create_persons.sql`} />

      <Alert type="info">
        El script <code className="bg-blue-100 px-1 rounded">migrate.js</code> crea automáticamente una tabla <code className="bg-blue-100 px-1 rounded">_migrations</code> para registrar qué migraciones ya fueron ejecutadas. Si se ejecuta dos veces, no repite las ya ejecutadas.
      </Alert>

      <H3>Paso 4 – Seed (usuario admin inicial)</H3>
      <CodeBlock code={`# Crear usuario administrador inicial
npm run seed

# El script seed.js crea (si no existe):
#   Email:      admin@sigeci.com
#   Contraseña: Admin123!
#   Rol:        administrador
#
# Es idempotente: puede ejecutarse varias veces sin duplicar datos
# ⚠️ Cambiar la contraseña después del primer login`} />

      <H3>Paso 5 – Probar el backend</H3>
      <CodeBlock code={`# Iniciar manualmente para verificar que no hay errores
node src/server.js

# Deberías ver algo como:
# ✅ Conectado a PostgreSQL
# 🚀 Servidor corriendo en puerto 3001

# Probar en otra terminal o desde el navegador:
curl http://localhost:3001/api/v1/auth/me
# Respuesta esperada: {"success":false,"message":"Token no proporcionado"}

# Ctrl+C para detener
# Continuar al siguiente paso con PM2`} />
    </div>
  );
}

function SectionPM2() {
  return (
    <div>
      <H2>🔄 PM2 – Process Manager para Node.js</H2>

      <Alert type="info">
        <strong>Estado actual:</strong> PM2 aplica solo cuando el backend Node.js esté disponible. En la versión actual (solo frontend), Nginx sirve directamente los archivos estáticos del <code className="bg-blue-100 px-1 rounded">dist/</code> sin necesitar Node.js en el servidor. <strong>Podés saltar este paso</strong> e ir directo al Paso 8 (Nginx).
      </Alert>

      <P>PM2 mantiene el proceso Node.js corriendo en segundo plano, lo reinicia automáticamente si falla y lo restaura después de reinicios del servidor. Instalarlo ahora igual no hace daño.</P>

      <H3>Paso 1 – Instalar PM2</H3>
      <CodeBlock code={`# Instalar PM2 globalmente
sudo npm install -g pm2

# Verificar instalación
pm2 --version`} />

      <H3>Paso 2 – Iniciar el backend con PM2</H3>
      <Alert type="warning">
        Ajustá la ruta según dónde tengas el backend. Como el proyecto actual es <strong>solo frontend</strong>, la ruta <code className="bg-yellow-100 px-1 rounded">backend/</code> aún no existe.
      </Alert>
      <CodeBlock code={`# Ir al directorio del backend (elegir la ruta correcta)
cd /var/www/sigeci-backend     # si es repo separado
# ó
cd /var/www/sigeci/backend     # si es monorepo

# Iniciar la aplicación
pm2 start src/server.js --name "sigeci-backend" --env production

# Con más opciones (recomendado en producción):
pm2 start src/server.js \\
  --name "sigeci-backend" \\
  --env production \\
  --max-memory-restart 500M \\
  --log /var/log/pm2/sigeci-backend.log \\
  --time`} />

      <H3>Paso 3 – Configurar inicio automático al boot</H3>
      <CodeBlock code={`# Guardar la configuración actual de PM2
pm2 save

# Configurar PM2 para arrancar al iniciar el servidor
pm2 startup
# ⚠️ Este comando mostrará un comando para copiar y ejecutar con sudo.
# Por ejemplo:
# sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u ubuntu --hp /home/ubuntu
# Copiar y ejecutar ESE comando específico

# Después de ejecutarlo:
pm2 save`} />

      <H3>Comandos de PM2 más usados</H3>
      <CodeBlock code={`# Ver estado de todos los procesos
pm2 status

# Ver logs en tiempo real
pm2 logs sigeci-backend

# Ver logs con timestamps
pm2 logs sigeci-backend --timestamp

# Monitor interactivo en tiempo real
pm2 monit

# Reiniciar (sin downtime = graceful reload)
pm2 reload sigeci-backend

# Reiniciar forzado
pm2 restart sigeci-backend

# Detener
pm2 stop sigeci-backend

# Eliminar del proceso list
pm2 delete sigeci-backend

# Ver información detallada
pm2 describe sigeci-backend

# Listar todos los logs
pm2 logs`} />

      <Alert type="success">
        Después de iniciar con PM2, el backend corre en <strong>http://127.0.0.1:3001</strong> y solo Nginx puede acceder a él desde afuera. El puerto 3001 NO debe estar expuesto en el firewall.
      </Alert>
    </div>
  );
}

function SectionNginx() {
  return (
    <div>
      <H2>🌐 Instalar y Configurar Nginx</H2>

      <H3>Paso 1 – Instalar Nginx</H3>
      <CodeBlock code={`sudo apt install -y nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# Verificar estado
sudo systemctl status nginx

# Probar: abrir http://ip-del-servidor en el navegador
# Debe mostrar la página de bienvenida de Nginx`} />

      <H3>Paso 2 – Crear configuración para SIGECI</H3>

      <Alert type="warning">
        La ruta del <code className="bg-yellow-100 px-1 rounded">root</code> es <strong>/var/www/sigeci/dist</strong> (no <code className="bg-yellow-100 px-1 rounded">frontend/dist</code>) porque el proyecto descargado tiene esa estructura directa.
      </Alert>

      <CodeBlock code={`sudo nano /etc/nginx/sites-available/sigeci`} />

      <CodeBlock lang="nginx" code={`# ============================================================
# SIGECI – Configuración Nginx
# Reemplazar "tudominio.com" con tu dominio real
#
# Estructura del proyecto en este servidor:
#   /var/www/sigeci/          ← raíz del proyecto
#   /var/www/sigeci/dist/     ← build de React (generado con npm run build)
# ============================================================

server {
    listen 80;
    listen [::]:80;
    server_name tudominio.com www.tudominio.com;

    # ── Frontend: archivos estáticos de React ───────────────
    # ⚠️ Ruta correcta: /var/www/sigeci/dist
    #    (NO /var/www/sigeci/frontend/dist)
    root /var/www/sigeci/dist;
    index index.html;

    # React Router (SPA): redirigir todo al index.html
    # Sin esto, al recargar una página interna da 404
    location / {
        try_files $uri $uri/ /index.html;
    }

    # ── Assets con caché largo ──────────────────────────────
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # ── Seguridad ────────────────────────────────────────────
    server_tokens off;
    client_max_body_size 20M;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;

    # ── Logs ─────────────────────────────────────────────────
    access_log /var/log/nginx/sigeci_access.log;
    error_log  /var/log/nginx/sigeci_error.log;
}

# ──────────────────────────────────────────────────────────────
# NOTA: Cuando integres el backend Node.js en el futuro,
# agregá este bloque dentro del server { } anterior:
#
# location /api/ {
#     proxy_pass http://127.0.0.1:3001;
#     proxy_http_version 1.1;
#     proxy_set_header Upgrade $http_upgrade;
#     proxy_set_header Connection 'upgrade';
#     proxy_set_header Host $host;
#     proxy_set_header X-Real-IP $remote_addr;
#     proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
#     proxy_set_header X-Forwarded-Proto $scheme;
#     proxy_cache_bypass $http_upgrade;
#     proxy_read_timeout 90;
# }
# ──────────────────────────────────────────────────────────────`} />

      <H3>Paso 3 – Activar el sitio</H3>
      <CodeBlock code={`# Crear enlace simbólico para activar el sitio
sudo ln -s /etc/nginx/sites-available/sigeci /etc/nginx/sites-enabled/

# Desactivar sitio por defecto (opcional)
sudo rm /etc/nginx/sites-enabled/default

# Verificar sintaxis de la configuración
sudo nginx -t
# ✅ Debe mostrar: syntax is ok / test is successful

# Recargar Nginx
sudo systemctl reload nginx`} />
    </div>
  );
}

function SectionHTTPS() {
  return (
    <div>
      <H2>🔒 HTTPS con Let's Encrypt (Certbot)</H2>

      <Alert type="warning">
        <strong>Requisitos antes de continuar:</strong>
        <ul className="mt-1 space-y-1">
          <li>• El dominio debe apuntar a la IP del servidor (DNS propagado)</li>
          <li>• El servidor debe ser accesible en el puerto 80 desde internet</li>
          <li>• Nginx debe estar corriendo y el sitio activado (paso anterior)</li>
        </ul>
      </Alert>

      <H3>Paso 1 – Instalar Certbot</H3>
      <CodeBlock code={`sudo apt install -y certbot python3-certbot-nginx`} />

      <H3>Paso 2 – Obtener certificado SSL</H3>
      <CodeBlock code={`# Obtener e instalar certificado automáticamente con Nginx
sudo certbot --nginx -d tudominio.com -d www.tudominio.com

# Durante el proceso Certbot preguntará:
# 1. Email de contacto para notificaciones
# 2. Aceptar términos de servicio (A)
# 3. ¿Compartir email con EFF? (N)
# 4. ¿Redirigir HTTP a HTTPS? → elegir 2 (Redirect, recomendado)

# Certbot modifica automáticamente la configuración de Nginx`} />

      <H3>Paso 3 – Verificar renovación automática</H3>
      <CodeBlock code={`# Testear renovación sin hacer cambios reales
sudo certbot renew --dry-run
# ✅ Debe completar sin errores

# Ver cuándo vence el certificado
sudo certbot certificates

# El certificado dura 90 días y se renueva automáticamente
# vía un timer de systemd (se crea automáticamente al instalar certbot)

# Verificar el timer:
sudo systemctl status certbot.timer`} />

      <H3>Configuración de Nginx post-certbot</H3>
      <P>Certbot modifica automáticamente el archivo de Nginx. La configuración final quedará así:</P>
      <CodeBlock lang="nginx" code={`server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name tudominio.com www.tudominio.com;

    ssl_certificate     /etc/letsencrypt/live/tudominio.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/tudominio.com/privkey.pem;
    include             /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam         /etc/letsencrypt/ssl-dhparams.pem;

    # ... resto de la configuración igual al paso anterior
}

# Redirección HTTP → HTTPS (agregada por Certbot)
server {
    listen 80;
    server_name tudominio.com www.tudominio.com;
    return 301 https://$host$request_uri;
}`} />
    </div>
  );
}

function SectionFirewall() {
  return (
    <div>
      <H2>🛡️ Configurar Firewall con UFW</H2>

      <Alert type="danger">
        <strong>CRÍTICO:</strong> Siempre habilitá SSH <em>antes</em> de activar el firewall para no quedarte sin acceso al servidor.
      </Alert>

      <H3>Configurar reglas</H3>
      <CodeBlock code={`# Ver estado actual
sudo ufw status

# Configurar política por defecto
sudo ufw default deny incoming
sudo ufw default allow outgoing

# ── Permitir SSH ────────────────────────────────────────────
# ⚠️ HACER PRIMERO ANTES DE ACTIVAR UFW
sudo ufw allow OpenSSH
# O por número de puerto:
sudo ufw allow 22/tcp

# ── Permitir HTTP y HTTPS ───────────────────────────────────
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# ── NO exponer el puerto de Node.js ─────────────────────────
# El puerto 3001 SOLO debe ser accesible por Nginx (interno)
# NO ejecutar: sudo ufw allow 3001

# ── NO exponer PostgreSQL al exterior ───────────────────────
# PostgreSQL SOLO debe ser accesible localmente (127.0.0.1)
# NO ejecutar: sudo ufw allow 5432

# ── Activar el firewall ─────────────────────────────────────
sudo ufw enable
# Confirmar con 'y'

# Verificar reglas activas
sudo ufw status verbose`} />

      <H3>Resultado esperado</H3>
      <CodeBlock code={`# sudo ufw status verbose
Status: active

To                   Action      From
--                   ------      ----
OpenSSH              ALLOW IN    Anywhere
80/tcp               ALLOW IN    Anywhere
443/tcp              ALLOW IN    Anywhere
OpenSSH (v6)         ALLOW IN    Anywhere (v6)
80/tcp (v6)          ALLOW IN    Anywhere (v6)
443/tcp (v6)         ALLOW IN    Anywhere (v6)`} />

      <H3>Si usás un puerto SSH personalizado</H3>
      <CodeBlock code={`# Si cambiaste el puerto SSH (ej: 2222)
sudo ufw allow 2222/tcp

# Asegurarte de NO bloquear el puerto actual antes de cambiarlo`} />
    </div>
  );
}

function SectionVerify() {
  return (
    <div>
      <H2>✅ Verificación Final del Sistema</H2>

      <H3>Verificar servicios activos</H3>
      <CodeBlock code={`# Nginx (único servicio requerido para frontend estático)
sudo systemctl status nginx
# ✅ Esperado: active (running)

# PostgreSQL (cuando se integre el backend)
sudo systemctl status postgresql
# ✅ Esperado: active (running)

# PM2 / Backend Node.js (cuando se integre el backend)
pm2 status
# ✅ Esperado: sigeci-backend | online`} />

      <H3>Test del frontend (versión actual)</H3>
      <CodeBlock code={`# Verificar que Nginx sirve los archivos de React correctamente
curl -I http://tudominio.com
# ✅ Esperado: HTTP/1.1 200 OK  (o 301 redirect a HTTPS)

curl -I https://tudominio.com
# ✅ Esperado: HTTP/2 200

# Verificar que el React Router funciona (no da 404 en rutas internas)
curl -I https://tudominio.com/dashboard
# ✅ Esperado: 200 (no 404) - porque Nginx tiene try_files → index.html

# Verificar que los assets cargan
curl -I https://tudominio.com/assets/
# ✅ Esperado: 200 o listado de archivos

# Probar desde el navegador:
# https://tudominio.com → debe mostrar el login de SIGECI`} />

      <H3>Test del backend (cuando esté disponible)</H3>
      <CodeBlock code={`# Test directo al Node.js (sin pasar por Nginx)
curl http://127.0.0.1:3001/api/v1/auth/me
# ✅ Esperado: {"success":false,"message":"Token no proporcionado"}

# Test de login
curl -X POST https://tudominio.com/api/v1/auth/login \\
  -H "Content-Type: application/json" \\
  -d '{"email":"admin@sigeci.com","password":"Admin123!"}' | python3 -m json.tool`} />

      <Alert type="success">
        <strong>Verificación rápida:</strong> Si al abrir <code className="bg-green-100 px-1 rounded">https://tudominio.com</code> en el navegador aparece la pantalla de login de SIGECI con el logo y los campos de usuario/contraseña, ¡la instalación del frontend fue exitosa!
      </Alert>

      <H3>Tabla de diagnóstico rápido</H3>
      <div className="overflow-x-auto">
        <table className="w-full text-xs mt-3">
          <thead>
            <tr className="bg-gray-100">
              <th className="text-left p-2 rounded-tl-lg">Síntoma</th>
              <th className="text-left p-2">Causa probable</th>
              <th className="text-left p-2 rounded-tr-lg">Solución</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {[
              ['502 Bad Gateway', 'Backend caído', 'pm2 restart sigeci-backend'],
              ['504 Gateway Timeout', 'Backend lento o colgado', 'Revisar pm2 logs'],
              ['Error conexión a DB', 'Credenciales o servicio parado', 'Verificar .env y pg status'],
              ['SSL expirado', 'Renovación automática falló', 'sudo certbot renew'],
              ['EACCES permission denied', 'Permisos de carpeta', 'sudo chown -R www-data /var/www/sigeci/frontend/dist'],
              ['Puerto 3001 no responde', 'PM2 no iniciado', 'pm2 start src/server.js --name sigeci-backend'],
              ['node: command not found', 'NodeSource no instalado', 'Repetir instalación de Node.js 22'],
              ['React Router 404', 'Nginx sin try_files', 'Verificar config de Nginx'],
            ].map(([s, c, sol], i) => (
              <tr key={i} className="hover:bg-gray-50">
                <td className="p-2 text-red-700 font-medium">{s}</td>
                <td className="p-2 text-gray-600">{c}</td>
                <td className="p-2 font-mono text-indigo-700 text-xs">{sol}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SectionMaintenance() {
  return (
    <div>
      <H2>🔧 Comandos de Mantenimiento Frecuentes</H2>

      <H3>Ver logs del sistema</H3>
      <CodeBlock code={`# Logs del backend Node.js en tiempo real
pm2 logs sigeci-backend

# Logs de Nginx
sudo tail -f /var/log/nginx/sigeci_access.log
sudo tail -f /var/log/nginx/sigeci_error.log

# Logs de PostgreSQL
sudo journalctl -u postgresql -f
sudo tail -f /var/log/postgresql/postgresql-16-main.log

# Logs del sistema operativo
sudo journalctl -f`} />

      <H3>Actualizar el frontend (versión actual)</H3>
      <CodeBlock code={`# ── Opción A: buildear en el servidor ──────────────────────
cd /var/www/sigeci

# Traer últimos cambios
git pull origin main

# Reinstalar dependencias si cambiaron
npm install

# Generar nuevo build de producción
npm run build
# Nginx sirve /var/www/sigeci/dist/ automáticamente
# No hace falta reiniciar Nginx

# ── Opción B: buildear en tu PC y subir el dist/ ───────────
# En tu PC local:
npm run build

# Subir al servidor (reemplaza los archivos existentes):
scp -r dist/ usuario@servidor:/var/www/sigeci/dist/

# Dar permisos si es necesario:
sudo chown -R www-data:www-data /var/www/sigeci/dist`} />

      <H3>Actualizar cuando haya backend</H3>
      <CodeBlock code={`# Actualizar backend (ajustar ruta según tu estructura)
cd /var/www/sigeci-backend     # si es repo separado
# ó
cd /var/www/sigeci/backend     # si es monorepo

git pull origin main
npm install --omit=dev
pm2 restart sigeci-backend`} />

      <H3>Backup de la base de datos</H3>
      <CodeBlock code={`# Crear backup completo
pg_dump -U sigeci_user -h 127.0.0.1 -Fc sigeci_db > \\
  /var/backups/sigeci/sigeci_$(date +%Y%m%d_%H%M%S).dump

# Backup en formato SQL plano (más legible)
pg_dump -U sigeci_user -h 127.0.0.1 sigeci_db > \\
  /var/backups/sigeci/sigeci_$(date +%Y%m%d).sql

# Restaurar backup
pg_restore -U sigeci_user -h 127.0.0.1 -d sigeci_db /var/backups/sigeci/sigeci_20240101.dump

# Script de backup automático con cron
# Editar crontab: crontab -e
# Agregar línea para backup diario a las 2AM:
# 0 2 * * * pg_dump -U sigeci_user -h 127.0.0.1 sigeci_db > /var/backups/sigeci/sigeci_$(date +\\%Y\\%m\\%d).sql`} />

      <H3>Renovar SSL manualmente</H3>
      <CodeBlock code={`# Renovar certificado
sudo certbot renew

# Recargar Nginx después de renovar
sudo systemctl reload nginx

# Ver fecha de vencimiento del certificado
sudo certbot certificates`} />

      <H3>Reiniciar todos los servicios</H3>
      <CodeBlock code={`# Orden recomendado de reinicio
sudo systemctl restart postgresql
sudo systemctl restart nginx
pm2 restart all

# Verificar que todo esté arriba
sudo systemctl status postgresql nginx
pm2 status`} />

      <H3>Monitoreo de recursos</H3>
      <CodeBlock code={`# Ver uso de CPU, memoria y disco
htop                          # monitor interactivo (instalar con: sudo apt install htop)
df -h                         # uso de disco
free -h                       # uso de memoria
pm2 monit                     # recursos de Node.js

# Ver conexiones activas a PostgreSQL
sudo -u postgres psql -c "SELECT count(*) FROM pg_stat_activity WHERE datname = 'sigeci_db';"

# Ver errores de Nginx en tiempo real
sudo tail -f /var/log/nginx/sigeci_error.log`} />
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// Componente principal
// ──────────────────────────────────────────────────────────────

export default function InstallGuidePage() {
  const [activeSection, setActiveSection] = useState<Section>('overview');

  const renderContent = () => {
    switch (activeSection) {
      case 'overview':    return <SectionOverview />;
      case 'nodejs':      return <SectionNodeJS />;
      case 'postgresql':  return <SectionPostgreSQL />;
      case 'project':     return <SectionProject />;
      case 'backend':     return <SectionBackend />;
      case 'pm2':         return <SectionPM2 />;
      case 'nginx':       return <SectionNginx />;
      case 'https':       return <SectionHTTPS />;
      case 'firewall':    return <SectionFirewall />;
      case 'verify':      return <SectionVerify />;
      case 'maintenance': return <SectionMaintenance />;
      default:            return null;
    }
  };

  const currentStep = steps.find((s) => s.id === activeSection);
  const currentIndex = steps.findIndex((s) => s.id === activeSection);

  return (
    <div className="flex h-full overflow-hidden">
      {/* Sidebar de navegación */}
      <aside className="w-64 bg-gray-900 flex-shrink-0 overflow-y-auto hidden lg:block">
        <div className="px-4 py-5 border-b border-gray-700">
          <p className="text-white font-bold text-sm">📖 Guía de Instalación</p>
          <p className="text-gray-400 text-xs mt-0.5">Ubuntu 24.04 · Sin Docker</p>
        </div>
        <nav className="py-3">
          {steps.map((step, i) => (
            <button
              key={step.id}
              onClick={() => setActiveSection(step.id)}
              className={`w-full text-left px-4 py-2.5 flex items-center gap-3 transition-all text-sm ${
                activeSection === step.id
                  ? 'bg-indigo-700 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
            >
              <span className="w-5 h-5 flex-shrink-0 flex items-center justify-center rounded-full bg-gray-700 text-xs font-bold text-gray-300">
                {i + 1}
              </span>
              <div>
                <p className="font-medium leading-tight">{step.icon} {step.title}</p>
                <p className="text-xs opacity-60 leading-tight">{step.subtitle}</p>
              </div>
            </button>
          ))}
        </nav>
      </aside>

      {/* Contenido principal */}
      <main className="flex-1 overflow-y-auto bg-white">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h1 className="text-lg font-bold text-gray-900">
              {currentStep?.icon} {currentStep?.title}
            </h1>
            <p className="text-xs text-gray-500">{currentStep?.subtitle}</p>
          </div>
          <span className="text-xs text-gray-400">Paso {currentIndex + 1} de {steps.length}</span>
        </div>

        {/* Menú móvil */}
        <div className="lg:hidden px-6 py-3 bg-gray-50 border-b border-gray-200 overflow-x-auto">
          <div className="flex gap-2">
            {steps.map((step) => (
              <button
                key={step.id}
                onClick={() => setActiveSection(step.id)}
                className={`flex-shrink-0 text-xs px-3 py-1.5 rounded-full font-medium transition-all ${
                  activeSection === step.id
                    ? 'bg-indigo-700 text-white'
                    : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                }`}
              >
                {step.icon} {step.title}
              </button>
            ))}
          </div>
        </div>

        {/* Contenido */}
        <div className="px-6 py-6 max-w-4xl">
          {renderContent()}

          {/* Navegación entre pasos */}
          <div className="flex items-center justify-between mt-10 pt-6 border-t border-gray-200">
            <button
              onClick={() => setActiveSection(steps[currentIndex - 1]?.id)}
              disabled={currentIndex === 0}
              className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              ← {steps[currentIndex - 1]?.title || ''}
            </button>
            <button
              onClick={() => setActiveSection(steps[currentIndex + 1]?.id)}
              disabled={currentIndex === steps.length - 1}
              className="flex items-center gap-2 text-sm bg-indigo-700 hover:bg-indigo-800 text-white px-4 py-2 rounded-xl disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              {steps[currentIndex + 1]?.title || ''} →
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
