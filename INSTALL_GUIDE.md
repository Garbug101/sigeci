# SIGECI – Guía de Instalación en Ubuntu 24.04 LTS
## Server Linux con Node.js 22, PostgreSQL 16, Nginx + HTTPS (Let's Encrypt)

---

## ÍNDICE
1. Preparación del servidor
2. Instalación de Node.js 22 (vía NodeSource)
3. Instalación de PostgreSQL 16
4. Configuración de PostgreSQL
5. Clonar / subir el proyecto
6. Configurar el Backend
7. Configurar PM2 (process manager)
8. Instalación de Nginx
9. Configurar Nginx como reverse proxy
10. HTTPS con Let's Encrypt (Certbot)
11. Firewall (UFW)
12. Verificación final

---

## PASO 1 – Preparación del servidor

```bash
# Actualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar dependencias base
sudo apt install -y curl git build-essential unzip wget gnupg ca-certificates lsb-release
```

---

## PASO 2 – Instalar Node.js 22 (NO usar apt directamente)

> ⚠️ IMPORTANTE: Ubuntu 24.04 instala Node.js 18 si usás `apt install nodejs`.
> Para instalar la versión 22 hay que usar el repositorio oficial de NodeSource.

```bash
# 1. Descargar e instalar el script de NodeSource para Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -

# 2. Instalar Node.js 22
sudo apt install -y nodejs

# 3. Verificar versiones
node --version   # debe mostrar v22.x.x
npm --version    # debe mostrar 10.x.x
```

---

## PASO 3 – Instalar PostgreSQL 16

> ⚠️ Ubuntu 24.04 puede traer PostgreSQL 16 por defecto, pero para asegurarse
> usamos el repositorio oficial de PostgreSQL.

```bash
# 1. Agregar la clave GPG y repositorio oficial de PostgreSQL
sudo install -d /usr/share/postgresql-common/pgdg
sudo curl -o /usr/share/postgresql-common/pgdg/apt.postgresql.org.asc \
  --fail https://www.postgresql.org/media/keys/ACCC4CF8.asc

sudo sh -c 'echo "deb [signed-by=/usr/share/postgresql-common/pgdg/apt.postgresql.org.asc] \
  https://apt.postgresql.org/pub/repos/apt $(lsb_release -cs)-pgdg main" \
  > /etc/apt/sources.list.d/pgdg.list'

# 2. Actualizar e instalar
sudo apt update
sudo apt install -y postgresql-16 postgresql-client-16

# 3. Verificar que el servicio esté activo
sudo systemctl status postgresql
sudo systemctl enable postgresql   # iniciar automáticamente al boot

# 4. Verificar versión
psql --version   # debe mostrar psql (PostgreSQL) 16.x
```

---

## PASO 4 – Configurar PostgreSQL

```bash
# 1. Cambiar a usuario postgres
sudo -i -u postgres

# 2. Crear base de datos y usuario para SIGECI
psql

-- Dentro de la consola psql:
CREATE DATABASE sigeci_db;
CREATE USER sigeci_user WITH ENCRYPTED PASSWORD 'TuPasswordSegura123!';
GRANT ALL PRIVILEGES ON DATABASE sigeci_db TO sigeci_user;
ALTER DATABASE sigeci_db OWNER TO sigeci_user;

-- Salir de psql
\q

# 3. Volver al usuario normal
exit
```

```bash
# 4. (Opcional) Permitir conexión local con contraseña
# Editar pg_hba.conf para usar md5/scram en lugar de peer
sudo nano /etc/postgresql/16/main/pg_hba.conf

# Buscar la línea:
# local   all   all   peer
# Cambiarla a:
# local   all   all   scram-sha-256

# Reiniciar PostgreSQL
sudo systemctl restart postgresql

# 5. Probar conexión
psql -U sigeci_user -d sigeci_db -h 127.0.0.1
# (ingresar contraseña cuando la pida)
```

---

## PASO 5 – Subir / clonar el proyecto

> ⚠️ **IMPORTANTE – Estructura real del proyecto:**
> El proyecto descargado es **solo frontend** (React + Vite + Tailwind).
> No tiene carpetas `backend/` ni `frontend/` separadas.

```bash
# Opción A: Subir archivos vía SCP desde tu PC local
scp -r ./sigeci usuario@ip-del-server:/var/www/sigeci

# Opción B: Clonar desde Git
cd /var/www
sudo git clone https://github.com/tu-org/sigeci.git
sudo chown -R $USER:$USER /var/www/sigeci

# Estructura REAL del proyecto descargado:
# /var/www/sigeci/
# ├── src/              ← código fuente React
# │   ├── modules/
# │   ├── context/
# │   ├── shared/
# │   └── App.tsx
# ├── index.html
# ├── package.json
# ├── vite.config.ts
# └── dist/             ← generado con npm run build (NO viene incluido)

# Instalar dependencias y buildear
cd /var/www/sigeci
npm install
npm run build
# Resultado: /var/www/sigeci/dist/ con los archivos estáticos

# Dar permisos a Nginx
sudo chown -R www-data:www-data /var/www/sigeci/dist
sudo chmod -R 755 /var/www/sigeci/dist
```

---

## PASO 6 – Configurar el Backend

> ⚠️ **ESTADO ACTUAL DEL PROYECTO:**
> El proyecto descargado es **solo frontend** (React + Vite + Tailwind).
> La carpeta `backend/` NO existe todavía.
> Esta sección aplica cuando se integre el backend Node.js + Express.
> **Por ahora, saltá directamente al PASO 8 (Nginx).**

> 📁 **¿Dónde vivirá el backend?**
> El backend será un proyecto separado o un monorepo.
> Opciones de estructura futura:
> ```
> /var/www/sigeci/           ← frontend (proyecto actual)
> /var/www/sigeci-backend/   ← backend separado
> # ó en monorepo:
> /var/www/sigeci/backend/   ← backend dentro del mismo repo
> /var/www/sigeci/frontend/  ← frontend (re-organizado)
> ```

### 6.1 – Crear el archivo .env

```bash
# Ir al directorio del backend cuando exista.
# Elegir según la estructura que uses:
cd /var/www/sigeci-backend     # si es repo separado
# ó
cd /var/www/sigeci/backend     # si es monorepo

cp .env.example .env
nano .env
```

Contenido del `.env`:

```env
# Base de datos
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=sigeci_db
DB_USER=sigeci_user
DB_PASSWORD=TuPasswordSegura123!

# JWT
JWT_SECRET=tu_secreto_jwt_muy_largo_y_seguro_aqui_cambiar_esto
JWT_EXPIRES_IN=8h

# Servidor
PORT=3001
NODE_ENV=production

# CORS (dominio del frontend)
CORS_ORIGIN=https://tudominio.com
```

### 6.2 – Instalar dependencias y ejecutar migraciones

Los archivos de migración están incluidos en el proyecto dentro de la carpeta `migrations/`:

```
migrations/
├── migrate.js               ← runner automático
├── seed.js                  ← datos iniciales
├── .env.example             ← template de variables
├── 001_create_users.sql     ← tabla users
├── 002_create_employees.sql ← tablas employees + employee_documents
└── 003_create_persons.sql   ← tablas persons + family_contacts + person_documents
```

```bash
# Opción A: Script automático (recomendado)
# Desde la raíz del proyecto (donde está el package.json del backend):
npm run migrate

# Ver qué ejecutaría sin hacer cambios:
npm run migrate:dry

# Opción B: Ejecutar archivos SQL manualmente
psql -U sigeci_user -d sigeci_db -h 127.0.0.1 -f migrations/001_create_users.sql
psql -U sigeci_user -d sigeci_db -h 127.0.0.1 -f migrations/002_create_employees.sql
psql -U sigeci_user -d sigeci_db -h 127.0.0.1 -f migrations/003_create_persons.sql

# Ejecutar seed (usuario admin inicial)
npm run seed
# Crea: admin@sigeci.com / Admin123!
# El script es idempotente (puede ejecutarse múltiples veces)
```

### 6.3 – Probar el backend antes de configurar PM2

```bash
cd /var/www/sigeci/backend
node src/server.js
# Ctrl+C para detener - si arranca sin error, continuar al paso 7
```

---

## PASO 7 – Instalar PM2 (Process Manager para Node.js)

> ⚠️ **ESTADO ACTUAL:** PM2 solo aplica cuando el backend Node.js esté disponible.
> Con el proyecto actual (solo frontend estático), Nginx sirve los archivos
> directamente sin necesitar Node.js corriendo. **Podés saltar al PASO 8.**

PM2 mantiene el proceso Node corriendo siempre, incluso tras reinicios del server.

```bash
# 1. Instalar PM2 globalmente
sudo npm install -g pm2

# 2. Iniciar el backend con PM2
# (elegir la ruta correcta según tu estructura)
cd /var/www/sigeci-backend     # si es repo separado
# ó
cd /var/www/sigeci/backend     # si es monorepo

pm2 start src/server.js --name "sigeci-backend" --env production

# 3. Guardar la configuración de PM2
pm2 save

# 4. Configurar PM2 para arrancar al boot del sistema
pm2 startup
# Este comando te dará un comando para copiar y ejecutar con sudo. Ejecutarlo.
# Ejemplo: sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u ubuntu --hp /home/ubuntu

# 5. Verificar que esté corriendo
pm2 status
pm2 logs sigeci-backend    # ver logs en tiempo real
pm2 monit                  # monitor interactivo
```

**Comandos útiles de PM2:**
```bash
pm2 restart sigeci-backend   # reiniciar
pm2 stop sigeci-backend      # detener
pm2 delete sigeci-backend    # eliminar del proceso
pm2 logs sigeci-backend      # ver logs
```

---

## PASO 8 – Instalar Nginx

```bash
# 1. Instalar Nginx
sudo apt install -y nginx

# 2. Iniciar y habilitar Nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# 3. Verificar estado
sudo systemctl status nginx

# 4. Probar desde el navegador: http://ip-del-server
# Debe mostrar la página de bienvenida de Nginx
```

---

## PASO 9 – Configurar Nginx como Reverse Proxy

### 9.1 – Build del frontend

```bash
# En tu PC local (o en el servidor si tenés acceso a npm):
cd /var/www/sigeci/frontend
npm install
npm run build
# Genera la carpeta dist/ con los archivos estáticos
```

### 9.2 – Configurar virtual host de Nginx

```bash
# Crear archivo de configuración
sudo nano /etc/nginx/sites-available/sigeci
```

Pegar este contenido (reemplazar `tudominio.com` con tu dominio real):

> ⚠️ **Ruta correcta**: `/var/www/sigeci/dist` (NO `/var/www/sigeci/frontend/dist`)
> porque el proyecto no tiene carpeta `frontend/` separada.

```nginx
# ============================================================
# SIGECI – Configuración Nginx
# Proyecto: solo frontend (React SPA)
# ============================================================

server {
    listen 80;
    listen [::]:80;
    server_name tudominio.com www.tudominio.com;

    # ── Frontend (archivos estáticos de React) ──────────────
    # ⚠️ Ruta correcta para este proyecto:
    root /var/www/sigeci/dist;
    index index.html;

    # Para React Router (SPA) – redirigir todo al index.html
    # Sin esto, recargar páginas internas da 404
    location / {
        try_files $uri $uri/ /index.html;
    }

    # ── Assets con caché largo ──────────────────────────────
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # ── Seguridad básica ────────────────────────────────────
    server_tokens off;
    client_max_body_size 20M;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;

    # Logs
    access_log /var/log/nginx/sigeci_access.log;
    error_log /var/log/nginx/sigeci_error.log;
}

# ── Cuando se integre el backend, agregar dentro del server{}: ──
# location /api/ {
#     proxy_pass http://127.0.0.1:3001;
#     proxy_http_version 1.1;
#     proxy_set_header Host $host;
#     proxy_set_header X-Real-IP $remote_addr;
#     proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
#     proxy_set_header X-Forwarded-Proto $scheme;
# }
```

```bash
# Activar el sitio
sudo ln -s /etc/nginx/sites-available/sigeci /etc/nginx/sites-enabled/

# Desactivar sitio por defecto (opcional)
sudo rm /etc/nginx/sites-enabled/default

# Verificar que la configuración sea válida
sudo nginx -t
# Debe mostrar: syntax is ok / test is successful

# Recargar Nginx
sudo systemctl reload nginx
```

---

## PASO 10 – HTTPS con Let's Encrypt (Certbot)

> ⚠️ Requisitos previos:
> - Tener un dominio apuntando a la IP del servidor (DNS configurado)
> - El servidor accesible en el puerto 80 desde internet

```bash
# 1. Instalar Certbot y el plugin de Nginx
sudo apt install -y certbot python3-certbot-nginx

# 2. Obtener e instalar el certificado SSL
sudo certbot --nginx -d tudominio.com -d www.tudominio.com

# Durante el proceso:
# - Ingresar email de contacto
# - Aceptar términos de servicio
# - Elegir opción de redirect (2 = redirigir HTTP a HTTPS automáticamente)

# 3. Verificar renovación automática
sudo certbot renew --dry-run
# Debe completar sin errores

# 4. El cron de renovación se crea automáticamente en:
# /etc/cron.d/certbot  o  systemctl list-timers | grep certbot
```

Después de certbot, el archivo de Nginx quedará así (certbot lo modifica automáticamente):

```nginx
server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name tudominio.com www.tudominio.com;

    ssl_certificate /etc/letsencrypt/live/tudominio.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/tudominio.com/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    # ... resto de la configuración igual
}

server {
    listen 80;
    server_name tudominio.com www.tudominio.com;
    return 301 https://$host$request_uri;
}
```

---

## PASO 11 – Firewall (UFW)

```bash
# 1. Verificar estado actual
sudo ufw status

# 2. Configurar reglas
sudo ufw default deny incoming
sudo ufw default allow outgoing

# Permitir SSH (¡IMPORTANTE! hacerlo antes de activar UFW)
sudo ufw allow OpenSSH
# o por puerto:
sudo ufw allow 22/tcp

# Permitir HTTP y HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# NO abrir el puerto 3001 al exterior (solo Nginx accede internamente)
# sudo ufw allow 3001  ← NO hacer esto

# 3. Activar firewall
sudo ufw enable
# Confirmar con 'y'

# 4. Verificar reglas activas
sudo ufw status verbose
```

---

## PASO 12 – Verificación final

```bash
# ── Verificar que todos los servicios estén activos ─────────

# PostgreSQL
sudo systemctl status postgresql
# ✅ Esperado: active (running)

# Nginx
sudo systemctl status nginx
# ✅ Esperado: active (running)

# Backend Node.js (via PM2)
pm2 status
# ✅ Esperado: sigeci-backend | online

# ── Test de conectividad ────────────────────────────────────

# Test backend directamente
curl http://127.0.0.1:3001/api/v1/auth/me
# ✅ Esperado: respuesta JSON (401 sin token está bien)

# Test a través de Nginx
curl http://tudominio.com/api/v1/auth/me
# ✅ Esperado: misma respuesta JSON

# Test HTTPS
curl https://tudominio.com/api/v1/auth/me
# ✅ Esperado: misma respuesta JSON con SSL

# ── Test de login ───────────────────────────────────────────
curl -X POST https://tudominio.com/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@sigeci.com","password":"Admin123!"}'
# ✅ Esperado: { success: true, data: { token: "..." } }
```

---

## RESUMEN – Arquitectura final

```
Internet
    │
    │ HTTPS :443
    ▼
┌─────────────┐
│    Nginx    │  ← Reverse Proxy + SSL termination
│  (Ubuntu)   │
└──────┬──────┘
       │
       ├── /           → /var/www/sigeci/frontend/dist/  (React SPA)
       │
       └── /api/       → http://127.0.0.1:3001  (Node.js via PM2)
                                │
                                ▼
                      ┌─────────────────┐
                      │  Node.js + Express│
                      │  (PM2 managed)   │
                      └────────┬─────────┘
                               │
                               ▼
                      ┌─────────────────┐
                      │  PostgreSQL 16   │
                      │  (local :5432)  │
                      └─────────────────┘
```

---

## COMANDOS DE MANTENIMIENTO FRECUENTES

```bash
# ── Ver logs ────────────────────────────────────────────────
pm2 logs sigeci-backend          # logs del backend en tiempo real
sudo tail -f /var/log/nginx/sigeci_error.log   # logs de Nginx
sudo journalctl -u postgresql -f  # logs de PostgreSQL

# ── Actualizar el proyecto ──────────────────────────────────
cd /var/www/sigeci
git pull origin main

# Actualizar backend:
cd backend && npm install
pm2 restart sigeci-backend

# Actualizar frontend (buildear en local y subir dist/):
cd frontend && npm run build
# Subir dist/ al servidor y Nginx sirve los archivos nuevos automáticamente

# ── Backup de la base de datos ──────────────────────────────
pg_dump -U sigeci_user -h 127.0.0.1 sigeci_db > backup_$(date +%Y%m%d).sql
# Restaurar:
psql -U sigeci_user -h 127.0.0.1 sigeci_db < backup_20240101.sql

# ── Renovar SSL manualmente ─────────────────────────────────
sudo certbot renew
sudo systemctl reload nginx

# ── Reiniciar todo ──────────────────────────────────────────
sudo systemctl restart postgresql
sudo systemctl restart nginx
pm2 restart all
```

---

## SOLUCIÓN DE PROBLEMAS COMUNES

| Problema | Causa probable | Solución |
|---|---|---|
| `502 Bad Gateway` | Backend caído | `pm2 restart sigeci-backend` |
| `504 Gateway Timeout` | Backend lento o colgado | Revisar `pm2 logs` |
| Error de conexión a DB | Credenciales o servicio | Verificar `.env` y `pg status` |
| Certificado SSL expirado | Renovación automática falló | `sudo certbot renew` |
| `EACCES permission denied` | Permisos de carpeta | `sudo chown -R www-data /var/www/sigeci/frontend/dist` |
| Puerto 3001 no responde | PM2 no iniciado | `pm2 start src/server.js --name sigeci-backend` |
| `node: command not found` | NodeSource no instalado | Repetir PASO 2 |
| React Router 404 | Nginx sin `try_files` | Verificar config de Nginx PASO 9 |
