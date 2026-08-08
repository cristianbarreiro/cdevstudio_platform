# Script de Sincronización de Submódulos (PowerShell)
$ErrorActionPreference = "Continue"

Write-Host "🔄 Actualizando y sincronizando todos los submódulos de CDev Studio..." -ForegroundColor Cyan
git submodule foreach --recursive 'git fetch origin; git merge origin/main'

Write-Host "📍 Estado actual de punteros en superproyecto:" -ForegroundColor Yellow
git submodule status
