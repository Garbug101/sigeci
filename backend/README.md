# SIGECI – Backend API

## Estructura de archivos

```
backend/
├── src/
│   ├── server.js              ← PUNTO DE ENTRADA  ← node src/server.js
│   ├── app.js                 ← configuración Express
│   ├── config/
│   │   └── database.js        ← Pool de PostgreSQL
│   ├── middlewares/
│   │   ├── authMiddleware.js  ← verificación JWT
│   │   ├── roleMiddleware.js  ← control de roles
│   │   └── errorHandler.js    ← manejo centralizado de errores
│   └── modules/
│       ├── index.js           ← registro de módulos ⭐
│       ├── auth/              ← login, register, usuarios
│       ├── employees/         ← empleados y aspirantes
│       └── persons/           ← concurrentes y residentes
├── package.json
├── .env.example               ← copiar como .env
└── README.md                  ← este archivo
```

---

## Instalación en el servidor

### 1. Ir al directorio del backend

```bash
cd /var/www/sigeci/backend
```

### 2. Crear el archivo .env

```bash
cp .env.example .env
nano .env
```

Completar con los datos reales:
```env
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=sigeci_db
DB_USER=sigeci_user
DB_PASSWORD=TuPasswordReal123!
JWT_SECRET=tu_secreto_de_64_chars_minimo_generado_con_crypto
PORT=3001
NODE_ENV=production
CORS_ORIGIN=https://tudominio.com
```

### 3. Instalar dependencias

```bash
npm install --omit=dev
```

### 4. Ejecutar migraciones SQL

```bash
# Desde la raíz del proyecto (donde están las migraciones)
cd /var/www/sigeci

# Ver qué se va a ejecutar (sin hacer cambios)
node migrations/migrate.js --dry-run

# Ejecutar migraciones
node migrations/migrate.js

# Crear usuario administrador inicial
node migrations/seed.js
# → admin@sigeci.com / Admin123!
```

### 5. Probar el servidor manualmente

```bash
cd /var/www/sigeci/backend
node src/server.js
```

Deberías ver:
```
╔══════════════════════════════════════════════════╗
║   SIGECI – Sistema de Gestión Institucional      ║
╚══════════════════════════════════════════════════╝

✅ Conectado a PostgreSQL: 2024-01-01T00:00:00.000Z
🚀 Servidor corriendo en http://0.0.0.0:3001
```

Probar con curl:
```bash
curl http://localhost:3001/api/health
# {"success":true,"message":"SIGECI API funcionando correctamente"}

curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@sigeci.com","password":"Admin123!"}'
# {"success":true,"data":{"token":"eyJ...","user":{...}}}
```

### 6. Correr con PM2 (producción)

```bash
# Instalar PM2 globalmente (si no está instalado)
sudo npm install -g pm2

# Iniciar el backend
cd /var/www/sigeci/backend
pm2 start src/server.js --name "sigeci-backend" --env production

# Guardar configuración
pm2 save

# Configurar inicio automático al boot
pm2 startup
# (copiar y ejecutar el comando que muestra)
pm2 save
```

---

## Scripts disponibles

```bash
npm start          # node src/server.js
npm run dev        # node --watch src/server.js (recarga automática)
```

---

## Endpoints de la API

### Auth (`/api/v1/auth`)
| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/login` | No | Iniciar sesión |
| GET | `/me` | Sí | Datos del usuario actual |
| POST | `/register` | Admin | Crear nuevo usuario |
| GET | `/users` | Admin/Adm | Listar usuarios |
| PATCH | `/users/:id/status` | Admin | Activar/desactivar |

### Employees (`/api/v1/employees`)
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/` | Listar empleados activos |
| GET | `/aspirants` | Listar aspirantes |
| GET | `/:id` | Detalle del empleado |
| POST | `/` | Crear empleado/aspirante |
| PUT | `/:id` | Editar empleado |
| PATCH | `/:id/status` | Cambiar estado |
| POST | `/:id/convert` | Convertir aspirante a empleado |
| DELETE | `/:id` | Soft delete |

### Persons (`/api/v1/persons`)
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/` | Listar (filtrar por `service_type`) |
| GET | `/:id` | Detalle con familiares |
| POST | `/` | Crear concurrente/residente |
| PUT | `/:id` | Editar |
| PATCH | `/:id/discharge` | Registrar egreso |
| GET | `/:id/family-contacts` | Listar contactos |
| POST | `/:id/family-contacts` | Agregar contacto |
| PUT | `/:id/family-contacts/:cid` | Editar contacto |
| DELETE | `/:id/family-contacts/:cid` | Eliminar contacto |

---

## Formato de respuestas

```json
// Éxito
{ "success": true, "data": {}, "message": "..." }

// Lista paginada
{ "success": true, "data": [], "pagination": { "page": 1, "limit": 20, "total": 100, "totalPages": 5 } }

// Error
{ "success": false, "message": "...", "errors": [] }
```
