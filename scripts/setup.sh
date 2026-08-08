#!/usr/bin/env bash
# Script de Configuración Inicial de CDev Studio (Bash)
set -e

echo "🚀 Configurando la plataforma CDev Studio (Superproyecto + Submódulos)..."

git submodule init
git submodule update --init --recursive --remote

echo "⚙️ Configurando seguimiento de ramas en submódulos..."
git config submodule.recurse true

echo "✅ Inicialización completada exitosamente."
