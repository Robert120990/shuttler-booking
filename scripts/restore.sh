#!/usr/bin/env bash
# ========================================================
# Script de Restauración de Base de Datos e Imágenes
# ========================================================

set -euo pipefail

if [ -z "${1:-}" ]; then
  echo "Uso: ./scripts/restore.sh <archivo_de_respaldo.tar.gz o .sqlite>"
  echo "Ejemplo: ./scripts/restore.sh backups/shuttler_backup_20261015_120000.tar.gz"
  exit 1
fi

RESTORE_FILE="$1"

if [ ! -f "$RESTORE_FILE" ]; then
  echo "❌ El archivo '$RESTORE_FILE' no existe."
  exit 1
fi

echo "⚠️ ATENCIÓN: Esta acción reemplazará los datos actuales del contenedor con el respaldo."
read -p "¿Deseas continuar? (s/N): " CONFIRM
if [[ ! "$CONFIRM" =~ ^[sS]$ ]]; then
  echo "Operación cancelada."
  exit 0
fi

if [[ "$RESTORE_FILE" == *.tar.gz ]]; then
  TEMP_RESTORE_DIR="/tmp/shuttler_restore_$(date +%s)"
  mkdir -p "$TEMP_RESTORE_DIR"
  tar -xzf "$RESTORE_FILE" -C "$TEMP_RESTORE_DIR"
  
  echo "🔄 Restaurando base de datos e imágenes en el contenedor..."
  docker cp "$TEMP_RESTORE_DIR/data/." shuttler-app:/data/
  rm -rf "$TEMP_RESTORE_DIR"
elif [[ "$RESTORE_FILE" == *.sqlite ]]; then
  echo "🔄 Restaurando únicamente archivo de base de datos..."
  docker cp "$RESTORE_FILE" shuttler-app:/data/database.sqlite
fi

echo "🔄 Reiniciando aplicación para aplicar los cambios..."
docker compose restart app

echo "✅ Restauración finalizada correctamente."
