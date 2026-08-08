# AGENTS.md - System & AI Agent Directives

> **Plataforma CDev Studio (`cdev-platform`)**  
> Contexto global, reglas de arquitectura monorrepo híbrido y directivas de desarrollo para asistentes e IAs.

---

## 🚨 DIRECTIVA STRICTA DE GOBERNANZA DE DOCUMENTACIÓN

Cualquier agente de IA (Antigravity, Gemini, Copilot, Cursor, etc.) o desarrollador que agregue, modifique o elimine funcionalidades, endpoints, servicios o módulos en este repositorio **DEBE ACTUALIZAR INMEDIATAMENTE**:

1. **`AGENTS.md`** (Raíz y submódulos afectados).
2. **`README.md`** (Instrucciones para desarrolladores y estructura).
3. **Archivos de `docs/`** (`architecture.md`, `database.md`, `api-contracts.md`, `ai-context.md`, `design-system.md`).

> **Regla de Oro**: La documentación es la **Fuente Única de Verdad (Single Source of Truth)**. Nunca se debe dar por terminada una tarea o refactorización sin haber sincronizado completamente la documentación correspondiente.

---

## 1. Contexto Global del Proyecto

`cdev-platform` es el repositorio padre (**superproyecto**) de **CDev Studio**. Funciona como núcleo de gobernanza arquitectónica, centralización de documentación técnica y contexto unificado para IA.

El ecosistema está compuesto por dos capas principales:

### A. Aplicaciones Front-end (`apps/`) - Submódulos Git
- **`apps/landing`** (Puerto 3000): Portal público, landing page comercial y captación de leads. Apunta a `cdev_landing.git`.
- **`apps/client-dashboard`** (Puerto 3001): Portal cliente SaaS para seguimiento de proyectos, entregables y soporte. Apunta a `cdev_client_dashboard.git`.
- **`apps/backoffice`** (Puerto 3002): Panel de administración interno para gestión operativa, CRM y finanzas. Apunta a `cdev_backoffice.git`.

### B. Capa de Servicios Backend (`services/`) - Microservicios Desacoplados
- **`services/auth-api`** (Puerto 4001): Autenticación JWT, emisión/rotación de tokens y RBAC (`admin`, `client`, `developer`).
- **`services/projects-api`** (Puerto 4002): CRUD de proyectos, estados, hitos, entregables y cálculo de progreso.
- **`services/clients-api`** (Puerto 4003): Gestión CRM de empresas clientes y perfiles corporativos.

---

## 2. Orquestación de Desarrollo Simultáneo

El superproyecto incluye scripts globales en `package.json` utilizando `concurrently` para lanzar todo el ecosistema con un solo comando:

- **`npm run dev`**: Inicia los 3 microservicios backend y las 3 apps frontend simultáneamente con logs etiquetados por color.
- **`npm run dev:services`**: Inicia solo la capa de microservicios backend (`:4001`, `:4002`, `:4003`).
- **`npm run dev:apps`**: Inicia solo la capa de aplicaciones frontend (`:3000`, `:3001`, `:3002`).

---

## 3. Mapa Completo del Sistema

```
cdev-platform/
├── apps/
│   ├── landing/              # Submódulo Git -> cdev_landing.git (React 19 + Vite :3000)
│   ├── client-dashboard/     # Submódulo Git -> cdev_client_dashboard.git (React 19 + Vite :3001)
│   └── backoffice/           # Submódulo Git -> cdev_backoffice.git (React 19 + Vite :3002)
│
├── services/
│   ├── auth-api/             # Microservicio Auth & RBAC (Express + TS + JWT :4001)
│   ├── projects-api/         # Microservicio Proyectos & Entregables (Express + TS :4002)
│   └── clients-api/          # Microservicio CRM Clientes (Express + TS :4003)
│
├── docs/
│   ├── ai-context.md         # Contexto Maestro para IAs (Gemini, Antigravity, Copilot, Cursor)
│   ├── architecture.md       # Especificación de Arquitectura Híbrida & Diagramas
│   ├── database.md           # Modelo ER, esquemas de BD y migraciones
│   ├── api-contracts.md      # Especificación OpenAPI 3.0 / DTOs / RFC 7807
│   └── design-system.md      # Tokens de diseño visual UI (Dark mode, Glassmorphism)
│
├── scripts/
│   ├── setup.sh / .ps1       # Cloned inicial & setup recursivo de submódulos
│   ├── sync-submodules.sh/.ps1 # Sincronización de ramas y punteros de Git
│   └── check-health.sh / .ps1# Script de diagnóstico de estado de Git
│
├── AGENTS.md                 # Directivas globales de gobernanza para IAs
├── README.md                 # Manual operativo principal para desarrolladores
├── package.json              # Orquestador global de desarrollo simultáneo
├── .gitmodules               # Configuración de submódulos Git
├── .env.example              # Variables de entorno globales
└── .editorconfig             # Reglas de formateo universal
```

---

## 4. Principios de Arquitectura Monorrepo Híbrido

1. **Aislamiento de Aplicaciones**: Cada aplicación en `apps/` es un repositorio Git independiente con su propio historial, versiones y pipeline de CI/CD.
2. **Punteros de Commit Explícitos**: El superproyecto `cdev-platform` rastrea hashes específicos de commits de cada submódulo, garantizando la compatibilidad entre versiones del ecosistema.
3. **No Romper la Independencia**: No crear dependencias cruzadas directas por ruta de archivos relativa entre submódulos (ej: `import x from '../../landing/src/...'` está **ESTRICTAMENTE PROHIBIDO**).
4. **Comunicación Vía APIs/Contratos**: Toda interacción entre aplicaciones y backend debe realizarse mediante los microservicios en `services/` a través de APIs REST documentadas en `docs/api-contracts.md`.

---

## 5. Estándar de Código y Convenciones Tecnológicas

- **Front-end**: React 19 + TypeScript (Vite) + TailwindCSS v4 + Lucide Icons + Motion.
- **Back-end**: Node.js + TypeScript (Express) + Zod validation + JWT auth + bcryptjs.
- **Tipado**: TypeScript estricto. Prohibido el uso de `any`. Definir interfaces exportables e inmutables.
- **Errores**: Formato RFC 7807 Problem Details en todas las APIs.
- **Seguridad**: Autenticación Bearer JWT en header `Authorization`. Control de acceso RBAC por rol (`admin`, `client`, `developer`).

---

## 6. Estructura de Documentación Técnica

- **Visión General e Integración de IA**: [`docs/ai-context.md`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/docs/ai-context.md)
- **Arquitectura de Monorrepo Híbrido**: [`docs/architecture.md`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/docs/architecture.md)
- **Estrategia de Base de Datos y Datos**: [`docs/database.md`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/docs/database.md)
- **Contratos de API e Interoperabilidad**: [`docs/api-contracts.md`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/docs/api-contracts.md)
- **Sistema de Diseño Visual**: [`docs/design-system.md`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/docs/design-system.md)
