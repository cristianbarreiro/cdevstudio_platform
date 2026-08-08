#!/usr/bin/env bash
# Script de Sincronización de Submódulos (Bash)
set -e

echo "🔄 Actualizando y sincronizando todos los submódulos de CDev Studio..."
git submodule foreach --recursive 'git fetch origin && git merge origin/main || true'

echo "📍 Estado actual de punteros en superproyecto:"
git submodule status
