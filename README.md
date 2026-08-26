# CDev Studio Platform (`cdev-platform`)

> **Plataforma Tecnológica CDev Studio - Monorrepo Híbrido & Microservicios Desacoplados**  
> Repositorio Núcleo de Gobernanza, Contexto de IA y Orquestación Global.

---

## 📌 Visión General del Ecosistema

**CDev Studio** es una plataforma tecnológica escalable estructurada en tres capas principales:

1. **Aplicaciones Front-end (`apps/`)**: Tres aplicaciones independientes gestionadas mediante **Git Submodules**.
2. **Servicios Backend (`services/`)**: Tres microservicios independientes construidos con **TypeScript + Express**, validados con **Zod** y protegidos con **JWT / RBAC**.
3. **Base de Datos (`database/`)**: Capa de persistencia **PostgreSQL** con migraciones SQL versionadas, seeds idempotentes y pool de conexión compartido.

```
cdev-platform/
├── apps/
│   ├── landing/           # Landing Page & Portal Comercial (:3000) [Submódulo Git]
│   ├── client-dashboard/  # Portal de Clientes SaaS (:3001) [Submódulo Git]
│   └── backoffice/        # Panel de Administración Interno (:3002) [Submódulo Git]
│
├── services/
│   ├── auth-api/          # Microservicio de Autenticación, JWT & RBAC (:4001)
│   ├── projects-api/      # Microservicio de Proyectos, Entregables e Hitos (:4002)
│   └── clients-api/       # Microservicio CRM de Empresas Clientes (:4003)
│
├── database/              # Capa de Persistencia PostgreSQL
│   ├── migrations/        # Migraciones SQL versionadas (001..012)
│   ├── seeds/             # Datos iniciales idempotentes de desarrollo
│   ├── schema/            # Snapshot declarativo del esquema actual
│   ├── scripts/           # Utilidades (runner de seeds)
│   ├── connection.ts      # Pool de conexión pg.Pool compartido
│   └── package.json       # Dependencias: pg, node-pg-migrate
│
├── docs/                  # Documentación Técnica & Fuente de Verdad del Sistema
│   ├── ai-context.md      # Contexto Maestro para LLMs (Gemini, Antigravity, Copilot, Cursor)
│   ├── architecture.md    # Especificación de Arquitectura y Puertos
│   ├── database.md        # Modelo Entidad-Relación y Esquemas de Base de Datos
│   ├── api-contracts.md   # Especificación OpenAPI 3.0 & Contratos de APIs
│   └── design-system.md   # Tokens de Diseño Visual & Estética UI
│
├── scripts/               # Scripts de Automatización Multi-Plataforma (Bash & PowerShell)
│   ├── setup.sh (.ps1)    # Setup inicial & clonación recursiva de submódulos
│   ├── sync-submodules.sh # Sincronización de ramas y punteros
│   └── check-health.sh    # Diagnóstico de salud y estado de Git
│
├── AGENTS.md              # Directivas globales de desarrollo y gobernanza para IAs
├── README.md              # Manual operativo principal para desarrolladores
├── package.json           # Orquestación de desarrollo global con concurrently
├── .gitmodules            # Mapeo oficial de submódulos Git
├── .env.example           # Plantilla global de variables de entorno
└── .editorconfig          # Reglas de formateo universal
```

---

## ⚡ Ejecución Simultánea en Desarrollo (One-Command Dev)

¡Sí! El superproyecto está configurado con **`concurrently`** para iniciar todo el ecosistema con un solo comando desde la raíz del repositorio:

### 1. Ejecutar Todo el Ecosistema a la Vez (Frontends + Backends)
```bash
npm run dev
```
> Esto iniciará simultáneamente los 3 microservicios y los 3 frontends con salidas etiquetadas por color en una sola consola.

### 2. Comandos de Ejecución Granulares

| Comando | Descripción | Servicios / Apps Iniciados |
| :--- | :--- | :--- |
| `npm run dev` | **Todo el Ecosistema** | `AUTH-API` (4001), `PROJECTS-API` (4002), `CLIENTS-API` (4003), `LANDING` (3000), `CLIENT-DASH` (3001), `BACKOFFICE` (3002) |
| `npm run dev:services` | Solo Backend Layer | `AUTH-API` (4001), `PROJECTS-API` (4002), `CLIENTS-API` (4003) |
| `npm run dev:apps` | Solo Frontend Layer | `LANDING` (3000), `CLIENT-DASH` (3001), `BACKOFFICE` (3002) |
| `npm run dev:auth` | Individual | `services/auth-api` |
| `npm run dev:projects` | Individual | `services/projects-api` |
| `npm run dev:clients` | Individual | `services/clients-api` |
| `npm run dev:landing` | Individual | `apps/landing` |
| `npm run dev:client-dashboard` | Individual | `apps/client-dashboard` |
| `npm run dev:backoffice` | Individual | `apps/backoffice` |

### 3. Comandos de Base de Datos

| Comando | Descripción |
| :--- | :--- |
| `npm run db:setup` | Ejecuta migraciones + seeds (inicio completo) |
| `npm run db:migrate` | Ejecuta las migraciones SQL pendientes |
| `npm run db:migrate:down` | Revierte la última migración |
| `npm run db:seed` | Carga datos iniciales de desarrollo |
| `npm run db:reset` | Destruye y recrea la BD desde cero |

---

## 🌐 Matriz de Puertos en Desarrollo

| Módulo / Servicio | Puerto Local | URL Base | Descripción |
| :--- | :--- | :--- | :--- |
| **Landing Page** | `3000` | `http://localhost:3000` | Portal comercial público |
| **Client Dashboard** | `3001` | `http://localhost:3001` | Portal cliente SaaS |
| **Backoffice** | `3002` | `http://localhost:3002` | Panel de administración interno |
| **Auth API** | `4001` | `http://localhost:4001/api/v1` | Autenticación JWT, contraseñas bcrypt, RBAC |
| **Projects API** | `4002` | `http://localhost:4002/api/v1` | CRUD de proyectos, hitos, entregables |
| **Clients API** | `4003` | `http://localhost:4003/api/v1` | CRM corporativo de clientes |
| **PostgreSQL** | `5432` | `postgresql://localhost:5432/cdevstudio` | Base de datos relacional centralizada |

---

## 🛠️ Workflows de Git y Submódulos

### Modificar una Aplicación Frontend (`apps/landing`, `apps/client-dashboard`, `apps/backoffice`)

1. Entrar a la carpeta de la app:
   ```bash
   cd apps/landing
   git checkout main
   git pull origin main
   ```
2. Realizar cambios y comitear en el repositorio hijo:
   ```bash
   git add .
   git commit -m "feat: agrega nueva funcionalidad"
   git push origin main
   ```
3. Registrar la actualización de versión en el superproyecto (`cdev-platform`):
   ```bash
   cd ../..
   git add apps/landing
   git commit -m "chore(landing): actualizar puntero de submódulo"
   git push origin main
   ```

---

## 🗄️ Capa de Base de Datos (`database/`)

La plataforma utiliza **PostgreSQL** como motor de base de datos relacional, con 3 esquemas aislados por dominio:

| Esquema | Servicio | Tablas |
| :--- | :--- | :--- |
| `auth` | `auth-api` | `administrators` (Singleton), `users`, `refresh_tokens` |
| `clients` | `clients-api` | `companies` |
| `projects` | `projects-api` | `projects`, `milestones`, `deliverables`, `project_notes`, `project_requests`, `project_members`, `notifications` |
| `communication` | `projects-api` | `conversations`, `conversation_participants`, `messages` |

### Setup Inicial de la Base de Datos

```bash
# 1. Asegurarse de tener PostgreSQL corriendo en localhost:5432
# 2. Instalar dependencias del módulo database
npm --prefix database install

# 3. Ejecutar migraciones + seeds
npm run db:setup
```

Para más detalles, consultar [`database/README.md`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/database/README.md).

---

## 📜 Gobernanza de Documentación (Regla de Oro)

Cualquier cambio arquitectónico, incorporación de endpoints, servicios o modificación de carpetas debe ser **reflejado de inmediato en la documentación**:

- **[`AGENTS.md`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/AGENTS.md)**: Contexto y reglas para IAs.
- **[`README.md`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/README.md)**: Guía operativa para desarrolladores.
- **[`docs/`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/docs/)**: Especificaciones técnicas (`architecture.md`, `database.md`, `api-contracts.md`, `ai-context.md`, `design-system.md`).

---

## ⚖️ Licencia y Propiedad

© CDev Studio. Todos los derechos reservados.
