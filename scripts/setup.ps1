# Script de Configuración Inicial de CDev Studio (PowerShell)
$ErrorActionPreference = "Stop"

Write-Host "🚀 Configurando la plataforma CDev Studio (Superproyecto + Submódulos)..." -ForegroundColor Cyan

git submodule init
git submodule update --init --recursive --remote

Write-Host "⚙️ Configurando seguimiento de ramas en submódulos..." -ForegroundColor Yellow
git config submodule.recurse true

Write-Host "✅ Inicialización completada exitosamente." -ForegroundColor Green
