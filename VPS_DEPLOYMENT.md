# 🚀 Guía de Despliegue en Servidor VPS Linux con Docker y Caddy

Esta guía explica cómo ejecutar **Shuttler Booking (Trail Explorer)** completamente contenerizado con **Docker**, **Caddy (Proxy Inverso)** y **SQLite persistente**, garantizando que los datos y las imágenes nunca se borren al hacer `push` o actualizar el sistema.

---

## 🏗️ Arquitectura del Sistema

```
                 Internet / Navegadores
                           │
       Puertos disponibles: 9000 al 9100 (por defecto: 9000)
                           ▼
              ┌───────────────────────────┐
              │       shuttler-caddy      │
              │   (Caddy:2-alpine Proxy)  │
              │  - Compresión zstd / gzip │
              │  - Caché de imágenes      │
              │  - Cabeceras de seguridad │
              └─────────────┬─────────────┘
                            │ Red privada Docker (shuttler-network)
                            ▼ Puerto interno 3000
              ┌───────────────────────────┐
              │        shuttler-app       │
              │  (Node.js + React build)  │
              └─────────────┬─────────────┘
                            │
               Montaje de Volumen Persistente
                            ▼
              ┌───────────────────────────┐
              │       shuttler_data       │
              │  - database.sqlite        │  <-- 100% Persistente
              │  - /data/images/*         │  <-- 100% Persistente
              └───────────────────────────┘
```

---

## 🔒 ¿Cómo se conservan los datos e imágenes en cada `git push`?

1. **Volumen Docker Dedicado (`shuttler_data`)**:
   - Todo dato dinámico se guarda en `/data` (`/data/database.sqlite` y `/data/images`).
   - El volumen Docker reside en el host del VPS y es **completamente independiente** del ciclo de vida del contenedor.
   - Cuando ejecutas `git pull` y recompilas el contenedor (`docker compose build app && docker compose up -d`), Docker sustituye únicamente el contenedor de código, pero **reconecta el mismo volumen intacto**.

2. **Carga Inicial sin pérdida de datos (`server/initial-data/database.sqlite`)**:
   - Se ha creado una instantánea precargada con todos los datos que ya existen en tu sistema (usuarios, países, ciudades, shuttles, reservas y hostales).
   - En el **primer arranque** en el VPS, si `/data/database.sqlite` no existe, el sistema lo copia automáticamente desde `initial-data`.
   - A partir de ese momento, la base de datos queda viva en el volumen y **nunca más** vuelve a ser sobreescrita.

3. **Sincronización Inteligente de Imágenes**:
   - Todas las imágenes estáticas del repositorio se sincronizan automáticamente en `/data/images` al arrancar.
   - Si un archivo ya existe y tiene contenido, **no se sobreescribe**.
   - Las fotos nuevas subidas por administradores o usuarios van directo al volumen `/data/images` y además quedan respaldadas en base64 dentro de la tabla `image_storage` de SQLite.

---

## ⚙️ Puertos Disponibles (9000 al 9100)

Puedes elegir cualquier puerto libre entre el **9000 y el 9100** cambiando únicamente la variable `PORT` en tu archivo `.env`.

Por ejemplo:
- `PORT=9000` (por defecto)
- `PORT=9050`
- `PORT=9100`

Caddy se encarga de recibir el tráfico en el puerto configurado y dirigirlo internamente a la aplicación sin necesidad de tocar código ni el Caddyfile.

---

## 📋 Requisitos Previos en el VPS Linux

En tu servidor VPS (Ubuntu, Debian, etc.), asegúrate de tener instalado Docker y el plugin Docker Compose:

```bash
# Actualizar paquetes
sudo apt update && sudo apt upgrade -y

# Instalar Docker
curl -fsSL https://get.docker.com | sudo sh

# Agregar tu usuario al grupo docker para no requerir sudo
sudo usermod -aG docker $USER
newgrp docker

# Verificar instalación
docker --version
docker compose version
```

---

## 🚀 Paso a Paso: Primer Despliegue en el VPS

### 1. Clonar el Repositorio en el VPS

```bash
git clone https://github.com/Robert120990/shuttler-booking.git ~/shuttler-booking
cd ~/shuttler-booking
```

### 2. Configurar Variables de Entorno

Copia la plantilla `.env.example` a `.env`:

```bash
cp .env.example .env
nano .env
```

Configura tus valores:
```ini
# Puerto en el rango 9000 a 9100
PORT=9000

# URL pública para acceder (con la IP de tu VPS o tu dominio)
PUBLIC_URL=http://TU_IP_DEL_VPS:9000

# Dirección para Caddy (:9000 si accedes por IP, o tudominio.com si tienes DNS apuntando)
SITE_ADDRESS=:9000

# Llave JWT segura para producción
JWT_SECRET=tu_clave_secreta_super_segura_2026
```

Guarda con `Ctrl + O`, `Enter` y sal con `Ctrl + X`.

### 3. Dar Permisos de Ejecución a los Scripts

```bash
chmod +x scripts/*.sh
```

### 4. Iniciar los Servicios

Ejecuta el script automatizado:

```bash
./scripts/deploy.sh
```

O si prefieres el comando directo de Docker:

```bash
docker compose up -d --build
```

¡Listo! Tu aplicación estará corriendo en `http://TU_IP_DEL_VPS:9000`.

---

## 🔄 Sincronización Automática ante cada `git push`

Tienes dos formas de actualizar tu VPS tras realizar cambios locales:

### Opción A: Despliegue Automático con GitHub Actions (Recomendado)

Cada vez que hagas `git push origin main`, GitHub se conectará a tu VPS por SSH y ejecutará `./scripts/deploy.sh` automáticamente sin perder ningún dato.

1. Ve a tu repositorio en GitHub → **Settings** → **Secrets and variables** → **Actions**.
2. Agrega los siguientes secretos en **Repository secrets**:
   - `VPS_HOST`: La IP pública de tu VPS (ej: `142.93.xxx.xxx`).
   - `VPS_USER`: Tu usuario SSH del VPS (ej: `root` o `ubuntu`).
   - `VPS_SSH_KEY`: Tu clave privada SSH (`~/.ssh/id_rsa` o `~/.ssh/id_ed25519`).
   - `VPS_PORT`: Puerto SSH (usualmente `22`).
   - `VPS_PROJECT_PATH`: Ruta donde clonaste el proyecto (ej: `/root/shuttler-booking` o `/home/ubuntu/shuttler-booking`).

Una vez agregados, cada `git push` desencadenará la compilación y despliegue automático.

### Opción B: Actualización Manual en 1 Comando

Si prefieres actualizar tú mismo cuando quieras desde el VPS:

```bash
cd ~/shuttler-booking
./scripts/deploy.sh
```

El script se encarga de:
1. Descargar los últimos cambios (`git fetch` y `git reset --hard origin/main`).
2. Recompilar el contenedor de la aplicación.
3. Reiniciar los contenedores preservando la base de datos y las fotos.
4. Validar el estado del servicio mediante `/api/health`.
5. Eliminar imágenes viejas de compilaciones previas para no gastar espacio en disco.

---

## 💾 Respaldos y Restauración

### Crear un Respaldo Inmediato

Para crear un archivo comprimido `.tar.gz` con la base de datos actual y todas las fotos subidas:

```bash
./scripts/backup.sh
```

El archivo se guardará en `~/shuttler-booking/backups/shuttler_backup_YYYYMMDD_HHMMSS.tar.gz`.

### Restaurar un Respaldo

```bash
./scripts/restore.sh backups/shuttler_backup_20261015_120000.tar.gz
```

### Actualizar la Plantilla Base desde tu Máquina Local

Si agregas nuevos datos de prueba o configuración en tu entorno local y quieres que formen parte de la plantilla inicial para futuros despliegues:

```bash
cd server
npm run db:snapshot
git add initial-data/database.sqlite
git commit -m "chore: update base database snapshot"
git push origin main
```

---

## 🛠️ Comandos de Monitoreo Útiles

```bash
# Ver estado de los contenedores
docker compose ps

# Ver logs en tiempo real de la aplicación
docker compose logs -f app

# Ver logs de Caddy
docker compose logs -f caddy

# Reiniciar servicios
docker compose restart

# Detener los servicios (sin borrar datos)
docker compose down
```
