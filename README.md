# CDev Studio Platform (`cdev-platform`)

> **Arquitectura de Monorrepo Híbrido Basada en Git Submodules**  
> Repositorio Núcleo de Gobernanza, Contexto de IA y Orquestación Global.

---

## 📌 Visión General del Ecosistema

**CDev Studio** está estructurado como una plataforma desacoplada pero unificada. Cada módulo principal mantiene su propio repositorio independiente, mientras que `cdev-platform` actúa como el **superproyecto padre** que controla versiones compatibles, documentación técnica y contextos de Inteligencia Artificial.

```
cdev-platform/
├── apps/
│   ├── landing/           # Landing Page & Portal Comercial (Submódulo)
│   ├── client-dashboard/  # Portal de Clientes SaaS (Submódulo)
│   └── backoffice/        # Panel de Administración Interno (Submódulo)
│
├── docs/                  # Documentación Técnica & Contexto de IA
│   ├── ai-context.md      # Contexto Maestro para LLMs (Gemini, Antigravity, Copilot, Cursor)
│   ├── architecture.md    # Especificación de Arquitectura Híbrida
│   ├── database.md        # Estrategia de Base de Datos y Persistencia
│   ├── api-contracts.md   # Contratos de API REST / GraphQL / gRPC
│   └── design-system.md   # Tokens de Diseño Visual & UI
│
├── scripts/               # Scripts de Automatización (Bash & PowerShell)
│   ├── setup.sh (.ps1)    # Cloned inicial & inicialización de submódulos
│   ├── sync-submodules.sh # Sincronización de ramas y punteros
│   └── check-health.sh    # Diagnóstico de salud de submódulos
│
├── AGENTS.md              # Contexto y directivas de desarrollo para IAs
├── README.md              # Guía operativa del proyecto
└── .gitmodules            # Configuración de submódulos Git
```

---

## 🚀 Repositorios de los Submódulos

| Módulo | Directorio Local | Repositorio GitHub Original |
| :--- | :--- | :--- |
| **Landing Page** | `apps/landing` | [cdev_landing.git](https://github.com/cristianbarreiro/cdev_landing.git) |
| **Client Dashboard** | `apps/client-dashboard` | [cdev_client_dashboard.git](https://github.com/cristianbarreiro/cdev_client_dashboard.git) |
| **Backoffice** | `apps/backoffice` | [cdev_backoffice.git](https://github.com/cristianbarreiro/cdev_backoffice.git) |

---

## 🛠️ Guía Rápida de Comandos Git

### 1. Clonación del Proyecto Completo

Para clonar la plataforma con todos sus submódulos en un solo paso:

```bash
git clone --recurse-submodules https://github.com/cristianbarreiro/cdevstudio_platform.git cdev-platform
cd cdev-platform
```

Si clonaste sin la bandera `--recurse-submodules`:

```bash
git submodule update --init --recursive
```

---

### 2. Trabajo Diario e Individual en un Submódulo

Cuando trabajas en una aplicación específica (ej. `apps/landing`):

1. **Entrar al directorio del submódulo**:
   ```bash
   cd apps/landing
   git checkout main
   git pull origin main
   ```
2. **Realizar cambios y comitear en el repositorio hijo**:
   ```bash
   git add .
   git commit -m "feat: agrega sección de casos de éxito"
   git push origin main
   ```
3. **Actualizar el puntero en el repositorio padre (`cdev-platform`)**:
   ```bash
   cd ../.. # Regresar a la raíz de cdev-platform
   git add apps/landing
   git commit -m "chore(landing): actualizar puntero de submódulo a última versión de main"
   git push origin main
   ```

---

### 3. Sincronización Completa del Equipo

Para traer las últimas versiones de todos los submódulos registrados en el superproyecto:

```bash
# Opción A: Vía scripts de automatización
./scripts/sync-submodules.sh      # En Linux/macOS
.\scripts\sync-submodules.ps1    # En Windows PowerShell

# Opción B: Comando Git directo
git submodule update --remote --merge
```

---

## 🤖 Integración con Asistentes de IA (Google AI Studio, Gemini, Antigravity, Copilot, Cursor)

Para que las herramientas de IA tengan el 100% de contexto arquitectónico y de reglas de negocio al generar código:

1. El archivo principal de instrucciones para agentes es [`AGENTS.md`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/AGENTS.md).
2. El mapa técnico y reglas de negocio para LLMs están detallados en [`docs/ai-context.md`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/docs/ai-context.md).
3. Cada aplicación individual cuenta con su propio `AGENTS.md` dentro de `apps/<app_name>/AGENTS.md`.

---

## ⚖️ Licencia y Propiedad

© CDev Studio. Todos los derechos reservados.
