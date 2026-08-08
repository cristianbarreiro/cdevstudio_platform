#!/usr/bin/env bash
# Script de Diagnóstico de Salud de Submódulos (Bash)

echo "🔍 Verificando estado de salud de submódulos en CDev Studio..."
git submodule status

echo ""
echo "📌 Verificando si hay submódulos con cambios no comiteados:"
git submodule foreach 'git status -s'
