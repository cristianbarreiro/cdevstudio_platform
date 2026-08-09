# Especificación de Arquitectura de Plataforma (`docs/architecture.md`)

> **CDev Studio Superproject Architecture**  
> Diseño de monorrepo híbrido, capa de microservicios backend, persistencia PostgreSQL y estrategia de integración.

---

## 1. Visión General de la Arquitectura

`cdev-platform` implementa el patrón de **Monorrepo Híbrido con Capa de Servicios Desacoplada y Persistencia Centralizada**:

```mermaid
graph TD
    Super[cdev-platform / Superproyecto] --> AppsDir[apps/]
    Super --> ServicesDir[services/]
    Super --> DatabaseDir[database/]
    Super --> DocsDir[docs/]
    Super --> ScriptsDir[scripts/]

    AppsDir --> Landing[apps/landing]
    AppsDir --> ClientDash[apps/client-dashboard]
    AppsDir --> Backoffice[apps/backoffice]

    ServicesDir --> AuthAPI[services/auth-api :4001]
    ServicesDir --> ProjectsAPI[services/projects-api :4002]
    ServicesDir --> ClientsAPI[services/clients-api :4003]

    DatabaseDir --> Migrations[migrations/]
    DatabaseDir --> Seeds[seeds/]
    DatabaseDir --> Schema[schema/]
    DatabaseDir --> ConnPool["connection.ts (Pool)"]

    Backoffice -->|HTTP REST JWT| AuthAPI
    Backoffice -->|HTTP REST JWT| ProjectsAPI
    Backoffice -->|HTTP REST JWT| ClientsAPI

    ClientDash -->|HTTP REST JWT| AuthAPI
    ClientDash -->|HTTP REST JWT| ProjectsAPI

    AuthAPI -->|SQL via pg Pool| DB[(PostgreSQL<br/>cdevstudio)]
    ProjectsAPI -->|SQL via pg Pool| DB
    ClientsAPI -->|SQL via pg Pool| DB
```

---

## 2. Límites y Capas de la Plataforma

```
┌────────────────────────────────────────────────────────────────────────┐
│                        FRONTEND APPLICATIONS (apps/)                   │
├───────────────────────┬────────────────────────┬───────────────────────┤
│     apps/landing      │  apps/client-dashboard │    apps/backoffice    │
│  (Portal Comercial)   │    (Portal Cliente)    │ (Gestión Operativa)   │
└───────────┬───────────┴───────────┬────────────┴───────────┬───────────┘
            │                       │                        │
            ▼                       ▼                        ▼
┌────────────────────────────────────────────────────────────────────────┐
│                       BACKEND SERVICES LAYER (services/)               │
├───────────────────────┬────────────────────────┬───────────────────────┤
│   services/auth-api   │  services/projects-api │  services/clients-api │
│     (Puerto 4001)     │     (Puerto 4002)      │     (Puerto 4003)     │
│ • Autenticación JWT   │ • CRUD Proyectos       │ • CRM de Clientes     │
│ • Permisos RBAC       │ • Entregables e Hitos  │ • Datos Corporativos  │
│ • Usuarios & Roles    │ • Avance Porcentual    │ • Contactos Clave     │
└───────────┬───────────┴───────────┬────────────┴───────────┬───────────┘
            │                       │                        │
            ▼                       ▼                        ▼
┌────────────────────────────────────────────────────────────────────────┐
│                    DATA PERSISTENCE LAYER (database/)                  │
├───────────────────────┬────────────────────────┬───────────────────────┤
│    Schema: auth       │   Schema: projects     │   Schema: clients     │
│ • users               │ • projects             │ • companies           │
│ • refresh_tokens      │ • milestones           │                       │
│                       │ • deliverables         │                       │
│                       │ • project_notes        │                       │
├───────────────────────┴────────────────────────┴───────────────────────┤
│                   PostgreSQL — BD: cdevstudio (:5432)                  │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Matriz de Puertos y Servicios Backend

| Servicio | Puerto | Descripción | Autenticación |
| :--- | :--- | :--- | :--- |
| **`auth-api`** | `4001` | Emisión JWT, comprobación de roles, login, refresh tokens | Pública / Bearer JWT |
| **`projects-api`** | `4002` | Gestión de ciclo de vida de proyectos, hitos y entregables | Requiere Bearer JWT |
| **`clients-api`** | `4003` | Gestión CRM de clientes, contactos y métricas corporativas | Requiere Bearer JWT (Admin) |
| **PostgreSQL** | `5432` | Base de datos relacional centralizada | Credenciales PG internas |

---

## 4. Estrategia de Autenticación y RBAC

- **Controlador Centralizado (`auth-api`)**: Emite tokens firmados con roles `admin`, `client` o `developer`.
- **Inyección de Contexto**: Cada microservicio verifica el token JWT entrante en el header `Authorization: Bearer <token>` y filtra los recursos accesibles según el rol y el `clientId` del payload.

---

## 5. Capa de Persistencia (database/)

La capa de base de datos es un módulo independiente en la raíz del monorrepo que centraliza:

1. **Pool de conexión** (`connection.ts`): Singleton `pg.Pool` compartido por los microservicios.
2. **Migraciones SQL** (`migrations/`): 8 archivos SQL secuenciales con `Up` y `Down` (rollback).
3. **Seeds** (`seeds/`): Datos idempotentes de desarrollo que replican los datos demo actuales.
4. **Snapshot de esquema** (`schema/current-schema.sql`): Referencia declarativa del estado actual de la BD.

### Relación Servicios → Base de Datos

| Servicio | Esquema PostgreSQL | Tablas |
| :--- | :--- | :--- |
| `auth-api` | `auth` | `users`, `refresh_tokens` |
| `projects-api` | `projects` | `projects`, `milestones`, `deliverables`, `project_notes` |
| `clients-api` | `clients` | `companies` |

Cada servicio accede **únicamente** a las tablas de su esquema asignado. Las referencias cross-schema (ej: `projects.projects.client_id → clients.companies.id`) son **lógicas**, no FK físicas, para mantener la independencia de dominios.
