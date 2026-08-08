# Script de Diagnóstico de Salud de Submódulos (PowerShell)

Write-Host "🔍 Verificando estado de salud de submódulos en CDev Studio..." -ForegroundColor Cyan
git submodule status

Write-Host "`n📌 Verificando si hay submódulos con cambios no comiteados:" -ForegroundColor Yellow
git submodule foreach 'git status -s'
