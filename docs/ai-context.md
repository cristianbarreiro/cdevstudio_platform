# Contexto Global del Proyecto para Inteligencia Artificial (`docs/ai-context.md`)

> **Ecosistema CDev Studio (`cdev-platform`)**  
> Documento maestro diseñado para consumo de modelos LLM (Google AI Studio, Gemini 1.5/2.0, Antigravity, GitHub Copilot, Cursor).

---

## 1. Misión del Proyecto y Visión General

**CDev Studio** es una plataforma tecnológica integral compuesta por 3 aplicaciones front-end, 3 microservicios backend desacoplados y una capa de persistencia PostgreSQL centralizada.

### Frontends (`apps/`)
1. **Landing Page (`apps/landing`)**: Portal público comercial.
2. **Portal Cliente (`apps/client-dashboard`)**: Plataforma SaaS para clientes.
3. **Backoffice (`apps/backoffice`)**: Panel administrativo interno.

### Microservicios Backend (`services/`)
1. **`services/auth-api`** (`:4001`): Autenticación JWT, contraseñas bcrypt, roles (`admin`, `client`, `developer`).
2. **`services/projects-api`** (`:4002`): CRUD de proyectos, estados, hitos, entregables y cálculo de avance.
3. **`services/clients-api`** (`:4003`): CRM de empresas clientes y contactos.

### Base de Datos (`database/`)
- **Motor**: PostgreSQL 15+ con 3 esquemas aislados (`auth`, `projects`, `clients`).
- **7 tablas**: `auth.users`, `auth.refresh_tokens`, `clients.companies`, `projects.projects`, `projects.milestones`, `projects.deliverables`, `projects.project_notes`.
- **Driver**: `pg` (driver puro PostgreSQL para Node.js).
- **Migraciones**: `node-pg-migrate` — 8 archivos SQL secuenciales con rollback completo.
- **Conexión**: Pool compartido (`pg.Pool`) en `database/connection.ts`.

---

## 2. Taxonomía de Módulos y Puertos

| Módulo / Servicio | Directorio | Puerto | Responsabilidad |
| :--- | :--- | :--- | :--- |
| **Auth API** | `services/auth-api` | `4001` | Identidad, JWT, RBAC |
| **Projects API** | `services/projects-api` | `4002` | Proyectos, Entregables, Avance |
| **Clients API** | `services/clients-api` | `4003` | Perfiles corporativos CRM |
| **PostgreSQL** | `database/` | `5432` | Persistencia centralizada |
| **Landing** | `apps/landing` | `3000` | Conversión pública |
| **Client Dashboard** | `apps/client-dashboard` | `3001` | Portal cliente |
| **Backoffice** | `apps/backoffice` | `3002` | Panel de gestión interna |

---

## 3. Directivas Estrictas para Agentes de IA

1. **Aislamiento de Microservicios**: Cada microservicio backend en `services/` tiene su propio `package.json`, `openapi.json`, `tsconfig.json` y `AGENTS.md`. No mezclar dependencias ni importar código directamente entre servicios vía rutas relativas (`import ... from '../../auth-api/...'` está **PROHIBIDO**).
2. **Manejo de Errores Estandarizado**: Retornar errores en formato RFC 7807 (Problem Details).
3. **TypeScript Estricto**: Cero uso de `any` en modelos backend DTOs ni controladores Express.
4. **Migraciones Versionadas**: Todo cambio al esquema de BD debe realizarse mediante un archivo de migración SQL en `database/migrations/`, nunca con DDL directo.
5. **Esquemas Aislados**: Cada servicio opera sobre su esquema PostgreSQL asignado (`auth`, `projects`, `clients`). Las referencias cross-schema son lógicas, no FK físicas.
6. **Seeds Idempotentes**: Los datos de desarrollo en `database/seeds/` usan `ON CONFLICT DO NOTHING` para ejecución segura repetida.

---

## 4. Modelo de Datos Resumido para IA

```
auth.users           → { id, email, password_hash, name, role, client_id, created_at, updated_at }
auth.refresh_tokens   → { id, user_id→users, token_hash, expires_at, revoked_at, created_at }
clients.companies     → { id, company_name, industry, tax_id, contact_person(JSONB), status, counters, created_at, updated_at }
projects.projects     → { id, client_id→companies, name, description, status, progress_percentage, budget_usd, dates, created_at, updated_at }
projects.milestones   → { id, project_id→projects, title, due_date, completed, created_at }
projects.deliverables → { id, project_id→projects, title, description, file_url, submitted_at, created_at }
projects.project_notes→ { id, project_id→projects, author, content, created_at }
```
