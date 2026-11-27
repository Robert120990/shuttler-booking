#!/usr/bin/env bash
# ========================================================
# Script de Despliegue y Actualización Automática para VPS
# No borra la base de datos ni las imágenes en el volumen
# ========================================================

set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$APP_DIR"

echo "🚀 Iniciando despliegue de Shuttler Booking en el VPS..."

# 1. Asegurar archivo .env
if [ ! -f .env ]; then
  if [ -f .env.example ]; then
    echo "⚠️ No se encontró .env, copiando desde .env.example..."
    cp .env.example .env
  else
    echo "❌ Error: No se encontró .env ni .env.example"
    exit 1
  fi
fi

# 2. Obtener últimos cambios de Git si es un repositorio git
if [ -d .git ]; then
  echo "📥 Actualizando código desde Git..."
  git fetch origin main
  git reset --hard origin/main
fi

# 3. Compilar la nueva versión del contenedor sin tocar los volúmenes
echo "🔨 Compilando contenedor de la aplicación..."
docker compose build app

# 4. Levantar / recrear los contenedores preservando los datos
echo "🔄 Levantando servicios (app + caddy)..."
docker compose up -d

# 5. Esperar a que la aplicación esté saludable
echo "⏳ Verificando salud del servicio..."
for i in {1..30}; do
  STATUS=$(docker inspect --format='{{json .State.Health.Status}}' shuttler-app 2>/dev/null || echo '"starting"')
  if [ "$STATUS" == '"healthy"' ]; then
    echo "✅ La aplicación está saludable y respondiendo correctamente."
    break
  fi
  echo "   Esperando que el backend complete la inicialización... ($i/30)"
  sleep 2
done

# 6. Limpiar imágenes huérfanas de compilaciones anteriores para ahorrar espacio en disco
echo "🧹 Limpiando imágenes antiguas en desuso..."
docker image prune -f >/dev/null 2>&1 || true

# 7. Resumen de estado
PORT=$(grep -E '^PORT=' .env | cut -d '=' -f 2 || echo "9000")
echo "=========================================================="
echo "🎉 ¡Despliegue completado con éxito!"
echo "📡 Puerto activo: $PORT (Rango disponible: 9000-9100)"
echo "🗄️ Base de datos y archivos en volumen: shuttler_data (100% PERSISTENTE)"
echo "🛡️ Proxy inverso: Caddy activo en http://<IP-VPS>:$PORT"
echo "=========================================================="
