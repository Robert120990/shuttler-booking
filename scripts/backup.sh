#!/usr/bin/env bash
# ========================================================
# Script de Respaldo de Base de Datos e Imágenes
# ========================================================

set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKUP_DIR="$APP_DIR/backups"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_FILE="$BACKUP_DIR/shuttler_backup_$TIMESTAMP.tar.gz"

mkdir -p "$BACKUP_DIR"

echo "📦 Creando respaldo de datos de Shuttler Booking..."

# Verificar si el contenedor está corriendo
if docker ps --format '{{.Names}}' | grep -q "^shuttler-app$"; then
  TEMP_BACKUP_DIR="/tmp/shuttler_backup_$TIMESTAMP"
  mkdir -p "$TEMP_BACKUP_DIR"
  
  echo "📥 Extrayendo base de datos y carpeta de imágenes..."
  docker cp shuttler-app:/data "$TEMP_BACKUP_DIR/"
  
  tar -czf "$BACKUP_FILE" -C "$TEMP_BACKUP_DIR" data
  rm -rf "$TEMP_BACKUP_DIR"
  
  SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
  echo "✅ Respaldo generado con éxito:"
  echo "   Archivo: $BACKUP_FILE"
  echo "   Tamaño:  $SIZE"
else
  echo "❌ El contenedor 'shuttler-app' no está en ejecución. Inicia el sistema con docker compose up -d"
  exit 1
fi
