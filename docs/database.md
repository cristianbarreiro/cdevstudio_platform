# Estrategia de Base de Datos y Persistencia (`docs/database.md`)

> **Ecosistema CDev Studio**  
> Modelo de datos, esquemas PostgreSQL, migraciones versionadas y decisiones de diseño.

---

## 1. Modelo Entidad-Relación Completo

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : "posee tokens"
    USERS }o--o| COMPANIES : "pertenece a (si es client)"
    COMPANIES ||--o{ PROJECTS : "contrata"
    PROJECTS ||--o{ MILESTONES : "tiene hitos"
    PROJECTS ||--o{ DELIVERABLES : "tiene entregables"
    PROJECTS ||--o{ PROJECT_NOTES : "registra notas"

    USERS {
        uuid id PK "gen_random_uuid()"
        varchar email UK "NOT NULL, UNIQUE"
        varchar password_hash "NOT NULL (bcrypt)"
        varchar name "NOT NULL"
        enum role "admin | client | developer"
        uuid client_id FK "NULL → companies.id"
        timestamptz created_at "DEFAULT NOW()"
        timestamptz updated_at "DEFAULT NOW()"
    }

    REFRESH_TOKENS {
        uuid id PK "gen_random_uuid()"
        uuid user_id FK "NOT NULL → users.id CASCADE"
        varchar token_hash "SHA-256 del token"
        timestamptz expires_at "NOT NULL"
        timestamptz revoked_at "NULL = activo"
        timestamptz created_at "DEFAULT NOW()"
    }

    COMPANIES {
        uuid id PK "gen_random_uuid()"
        varchar company_name "NOT NULL"
        varchar industry "NOT NULL"
        varchar tax_id UK "NOT NULL, UNIQUE"
        jsonb contact_person "name, email, phone, role"
        enum status "active | lead | inactive"
        int total_projects_count "DEFAULT 0"
        int active_projects_count "DEFAULT 0"
        numeric total_spent_usd "NUMERIC(14,2)"
        timestamptz created_at "DEFAULT NOW()"
        timestamptz updated_at "DEFAULT NOW()"
    }

    PROJECTS {
        uuid id PK "gen_random_uuid()"
        uuid client_id FK "NOT NULL → companies.id"
        varchar name "NOT NULL"
        text description "DEFAULT empty"
        enum status "draft | in_progress | review | completed | archived"
        int progress_percentage "CHECK 0..100"
        numeric budget_usd "NUMERIC(14,2) CHECK >= 0"
        date start_date "NULL"
        date estimated_end_date "CHECK >= start_date"
        timestamptz created_at "DEFAULT NOW()"
        timestamptz updated_at "DEFAULT NOW()"
    }

    MILESTONES {
        uuid id PK "gen_random_uuid()"
        uuid project_id FK "NOT NULL → projects.id CASCADE"
        varchar title "NOT NULL"
        date due_date "NULL"
        boolean completed "DEFAULT false"
        timestamptz created_at "DEFAULT NOW()"
    }

    DELIVERABLES {
        uuid id PK "gen_random_uuid()"
        uuid project_id FK "NOT NULL → projects.id CASCADE"
        varchar title "NOT NULL"
        text description "DEFAULT empty"
        text file_url "NULL (externo)"
        timestamptz submitted_at "NULL"
        timestamptz created_at "DEFAULT NOW()"
    }

    PROJECT_NOTES {
        uuid id PK "gen_random_uuid()"
        uuid project_id FK "NOT NULL → projects.id CASCADE"
        varchar author "NOT NULL"
        text content "NOT NULL"
        timestamptz created_at "DEFAULT NOW()"
    }
```

---

## 2. Aislamiento por Esquemas PostgreSQL

La base de datos `cdevstudio` utiliza **PostgreSQL schemas** para aislar las tablas por dominio de negocio. Cada esquema es consumido exclusivamente por su microservicio correspondiente:

| Esquema | Servicio Consumidor | Tablas | Puerto |
| :--- | :--- | :--- | :--- |
| **`auth`** | `services/auth-api` | `administrators`, `users`, `refresh_tokens` | `:4001` |
| **`clients`** | `services/clients-api` | `companies` | `:4003` |
| **`projects`** | `services/projects-api` | `projects`, `milestones`, `deliverables`, `project_notes`, `project_requests`, `project_members`, `chat_messages`, `notifications` | `:4002` |

### Diagrama de Flujo de Datos

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         PostgreSQL — BD: cdevstudio                         │
├────────────────────┬─────────────────────┬──────────────────────────────────┤
│   SCHEMA: auth     │  SCHEMA: clients    │        SCHEMA: projects          │
│                    │                     │                                  │
│  ┌──────────────┐  │  ┌───────────────┐  │  ┌────────────┐ ┌────────────┐  │
│  │administrators│  │  │   companies   │  │  │  projects  │ │ milestones │  │
│  │ (singleton)  │  │  └───────────────┘  │  └─────┬──────┘ └────────────┘  │
│  └──────────────┘  │                     │        │                         │
│  ┌──────────────┐  │                     │  ┌─────┴──────┐ ┌────────────┐  │
│  │    users     │  │                     │  │deliverables│ │project_notes│ │
│  └──────┬───────┘  │                     │  └────────────┘ └────────────┘  │
│         │          │                     │                                  │
│  ┌──────┴───────┐  │                     │  ┌────────────┐ ┌────────────┐  │
│  │refresh_tokens│  │                     │  │  requests  │ │chat_notifs │  │
│  └──────────────┘  │                     │  └────────────┘ └────────────┘  │
├────────────────────┼─────────────────────┼──────────────────────────────────┤
│   auth-api :4001   │  clients-api :4003  │       projects-api :4002        │
└────────────────────┴─────────────────────┴──────────────────────────────────┘
```

---

## 3. Detalle de Tablas y Columnas

### 3.0. `auth.administrators` (Singleton Administrativo)

| Columna | Tipo | Constraints | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, DEFAULT `'a0000000-0000-0000-0000-000000000001'` | Identificador fijo del admin |
| `is_singleton` | `BOOLEAN` | NOT NULL, DEFAULT `true`, UNIQUE, CHECK (`is_singleton = true`) | Garantía estructural de único admin |
| `email` | `VARCHAR(255)` | NOT NULL, UNIQUE | Email administrativo global |
| `password_hash` | `VARCHAR(255)` | NOT NULL | Hash bcrypt. **Nunca exponer en JSON** |
| `name` | `VARCHAR(255)` | NOT NULL, DEFAULT `'Admin CDev'` | Nombre del administrador |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Timestamp de creación |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Timestamp de modificación |

### 3.1. `auth.users` (Usuarios Normales: Clientes y Desarrolladores)

| Columna | Tipo | Constraints | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, DEFAULT `gen_random_uuid()` | Identificador único |
| `email` | `VARCHAR(255)` | NOT NULL, UNIQUE | Correo electrónico de login |
| `password_hash` | `VARCHAR(255)` | NOT NULL | Hash bcrypt. **Nunca exponer en JSON** |
| `name` | `VARCHAR(255)` | NOT NULL | Nombre del usuario |
| `role` | `auth.user_role` | NOT NULL, DEFAULT `'client'` | Rol RBAC (`client` \| `developer`) |
| `client_id` | `UUID` | NULL | FK lógica → `clients.companies.id` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Fecha de creación |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Última actualización |

**Índices**: `idx_users_email`, `idx_users_role`, `idx_users_client_id` (parcial).

### 3.2. `auth.refresh_tokens`

| Columna | Tipo | Constraints | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Identificador único |
| `user_id` | `UUID` | FK → `auth.users(id)` CASCADE | Propietario del token |
| `token_hash` | `VARCHAR(512)` | NOT NULL | Hash SHA-256 del token |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | Fecha de expiración |
| `revoked_at` | `TIMESTAMPTZ` | NULL | NULL = activo |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Fecha de emisión |

### 3.3. `clients.companies`

| Columna | Tipo | Constraints | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Identificador único |
| `company_name` | `VARCHAR(255)` | NOT NULL | Nombre de la empresa |
| `industry` | `VARCHAR(150)` | NOT NULL | Sector industrial |
| `tax_id` | `VARCHAR(50)` | NOT NULL, UNIQUE | ID fiscal |
| `contact_person` | `JSONB` | NOT NULL, DEFAULT `'{}'` | Contacto: `{name, email, phone, role}` |
| `status` | `clients.client_status` | NOT NULL, DEFAULT `'lead'` | Estado del cliente |
| `total_projects_count` | `INT` | DEFAULT `0` | Total proyectos históricos |
| `active_projects_count` | `INT` | DEFAULT `0` | Proyectos activos |
| `total_spent_usd` | `NUMERIC(14,2)` | DEFAULT `0.00` | Gasto acumulado USD |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Fecha de registro |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Última actualización |

### 3.4. `projects.projects`

| Columna | Tipo | Constraints | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Identificador único |
| `client_id` | `UUID` | NOT NULL | FK lógica → `clients.companies.id` |
| `name` | `VARCHAR(255)` | NOT NULL | Nombre del proyecto |
| `description` | `TEXT` | DEFAULT `''` | Descripción detallada |
| `status` | `projects.project_status` | NOT NULL, DEFAULT `'draft'` | Estado actual |
| `progress_percentage` | `INT` | CHECK `0..100` | Porcentaje de avance |
| `budget_usd` | `NUMERIC(14,2)` | CHECK `>= 0` | Presupuesto en USD |
| `start_date` | `DATE` | NULL | Fecha de inicio |
| `estimated_end_date` | `DATE` | CHECK `>= start_date` | Fecha estimada de fin |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Fecha de creación |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Última actualización |

### 3.5. `projects.milestones`

| Columna | Tipo | Constraints | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Identificador único |
| `project_id` | `UUID` | FK → `projects.projects(id)` CASCADE | Proyecto padre |
| `title` | `VARCHAR(255)` | NOT NULL | Nombre del hito |
| `due_date` | `DATE` | NULL | Fecha límite |
| `completed` | `BOOLEAN` | DEFAULT `false` | Estado de completitud |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Fecha de creación |

### 3.6. `projects.deliverables`

| Columna | Tipo | Constraints | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Identificador único |
| `project_id` | `UUID` | FK → `projects.projects(id)` CASCADE | Proyecto padre |
| `title` | `VARCHAR(255)` | NOT NULL | Nombre del entregable |
| `description` | `TEXT` | DEFAULT `''` | Descripción |
| `file_url` | `TEXT` | NULL | URL del archivo (Figma, Drive, etc.) |
| `submitted_at` | `TIMESTAMPTZ` | NULL | Fecha de entrega |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Fecha de registro |

### 3.7. `projects.project_notes`

| Columna | Tipo | Constraints | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Identificador único |
| `project_id` | `UUID` | FK → `projects.projects(id)` CASCADE | Proyecto padre |
| `author` | `VARCHAR(255)` | NOT NULL | Autor de la nota |
| `content` | `TEXT` | NOT NULL | Contenido de la nota |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Fecha de publicación |

### 3.8. `projects.project_requests`

| Columna | Tipo | Constraints | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Identificador único |
| `client_id` | `UUID` | NOT NULL | Empresa solicitante |
| `user_id` | `UUID` | NULL | Usuario que envió la solicitud |
| `project_name` | `VARCHAR(255)` | NOT NULL | Título de la iniciativa |
| `challenge` | `TEXT` | DEFAULT `''` | Descripción del desafío de negocio |
| `category` | `VARCHAR(50)` | NOT NULL, DEFAULT `'web'` | Categoría tecnológica (`web`, `mobile`, `cloud`, `custom`) |
| `budget_range` | `INT` | NOT NULL, DEFAULT `50` | Presupuesto estimado en miles de USD |
| `estimated_timeline` | `VARCHAR(100)` | NOT NULL, DEFAULT `'1-3 Months'` | Rango de tiempo estimado |
| `client_name` | `VARCHAR(255)` | NOT NULL | Nombre del contacto |
| `client_email` | `VARCHAR(255)` | NOT NULL | Email corporativo |
| `status` | `VARCHAR(50)` | NOT NULL, DEFAULT `'pending'` | Estado (`pending`, `reviewed`, `approved`, `rejected`) |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Fecha de creación |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Última actualización |

### 3.9. `projects.project_members`

| Columna | Tipo | Constraints | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Identificador único |
| `project_id` | `UUID` | FK → `projects.projects(id)` CASCADE | Proyecto asignado |
| `user_id` | `UUID` | NULL | Usuario del sistema (si aplica) |
| `name` | `VARCHAR(255)` | NOT NULL | Nombre del miembro del equipo |
| `role` | `VARCHAR(100)` | NOT NULL, DEFAULT `'Developer'` | Rol técnico en el proyecto |
| `avatar` | `TEXT` | NULL | URL del avatar |
| `is_online` | `BOOLEAN` | NOT NULL, DEFAULT `false` | Estado de conexión |
| `active_tasks` | `INT` | NOT NULL, DEFAULT `0` | Cantidad de tareas activas asignadas |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Fecha de asignación |

### 3.10. `projects.chat_messages`

| Columna | Tipo | Constraints | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Identificador único |
| `client_id` | `UUID` | NOT NULL | Empresa dueña del canal |
| `user_id` | `UUID` | NULL | Usuario autor |
| `sender_name` | `VARCHAR(255)` | NOT NULL | Nombre para mostrar |
| `sender_role` | `VARCHAR(100)` | NOT NULL, DEFAULT `'Client'` | Rol del remitente |
| `sender_avatar` | `TEXT` | NULL | Avatar del remitente |
| `message_text` | `TEXT` | NOT NULL | Contenido del mensaje |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Timestamp de envío |

### 3.11. `projects.notifications`

| Columna | Tipo | Constraints | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Identificador único |
| `client_id` | `UUID` | NOT NULL | Empresa destinataria |
| `user_id` | `UUID` | NULL | Usuario específico (opcional) |
| `title` | `VARCHAR(255)` | NOT NULL | Título de la notificación |
| `description` | `TEXT` | NOT NULL, DEFAULT `''` | Mensaje descriptivo |
| `project_name` | `VARCHAR(255)` | NULL | Nombre del proyecto asociado |
| `category` | `VARCHAR(50)` | NOT NULL, DEFAULT `'update'` | Categoría (`milestone`, `update`, `deployment`, `approval`, `budget`) |
| `read` | `BOOLEAN` | NOT NULL, DEFAULT `false` | Estado de lectura |
| `action_text` | `VARCHAR(100)` | NULL | Texto del botón de acción |
| `milestone_details` | `JSONB` | NULL | Metadatos de hito `{completedItems, totalItems, badgeText}` |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `NOW()` | Timestamp de emisión |

---

## 4. Decisiones de Diseño

### 4.1. PostgreSQL como RDBMS
- **Soporte nativo de schemas**: Permite aislamiento de dominio sin múltiples bases de datos.
- **UUID nativo** (`gen_random_uuid()`): Sin necesidad de librerías externas.
- **JSONB**: Almacenamiento flexible para datos semi-estructurados (`contact_person`, `milestone_details`).
- **CHECK constraints**: Validación a nivel de BD para integridad de datos.
- **Estándar de la industria SaaS**: Excelente ecosistema, herramientas y soporte.

### 4.2. node-pg-migrate + pg (sin ORM)
- **SQL explícito**: Control total sobre cada query y migración.
- **Migraciones versionadas**: Archivos SQL secuenciales en Git.
- **Sin abstracción innecesaria**: Alineado con la filosofía TypeScript estricto de la arquitectura.
- **Rollback completo**: Cada migración incluye `Up` y `Down`.

### 4.3. Referencias lógicas cross-schema
- `auth.users.client_id` → `clients.companies.id`: Referencia lógica (no FK física) para mantener la independencia de esquemas.
- `projects.projects.client_id` → `clients.companies.id`: Mismo patrón.
- **Razonamiento**: Las FK cross-schema acoplarían los dominios a nivel de DDL. La integridad referencial se maneja en la capa de aplicación.

### 4.4. JSONB para datos embebidos
- `contact_person` en `clients.companies`: Estructura `{name, email, phone, role}`.
- `milestone_details` en `projects.notifications`: Estructura `{completedItems, totalItems, badgeText}`.

### 4.5. Soft-delete vs Hard-delete
- Actualmente se usa **hard delete** con `ON DELETE CASCADE` para entidades hijas.
- La estrategia de soft-delete (columna `deleted_at`) se evaluará en una iteración futura si el negocio lo requiere.

---

## 5. Proceso de Migraciones

```
database/migrations/
├── 001_create-schemas.sql          # Esquemas + extensión pgcrypto
├── 002_auth-users-table.sql        # auth.users + ENUM user_role
├── 003_auth-refresh-tokens-table.sql # auth.refresh_tokens
├── 004_clients-tables.sql          # clients.companies + ENUM client_status
├── 005_projects-tables.sql         # projects.projects + ENUM project_status
├── 006_projects-milestones-table.sql # projects.milestones
├── 007_projects-deliverables-table.sql # projects.deliverables
├── 008_projects-notes-table.sql    # projects.project_notes
├── 009_projects-requests-table.sql # projects.project_requests
├── 010_projects-members-table.sql  # projects.project_members
├── 011_projects-chat-messages-table.sql # projects.chat_messages
├── 012_projects-notifications-table.sql # projects.notifications
├── 013_create-admin-singleton-table.sql # auth.administrators (Singleton)
├── 014_create-communication-chat-system.sql # communication (conversations, participants, messages)
└── 015_create-project-hub-tables.sql # projects (requirements, sprints, tasks, files, deployments, activities)
```

### Comandos

| Comando (desde raíz) | Descripción |
| :--- | :--- |
| `npm run db:migrate` | Ejecutar todas las migraciones pendientes |
| `npm run db:migrate:down` | Revertir la última migración |
| `npm run db:seed` | Cargar datos iniciales de desarrollo |
| `npm run db:setup` | Migraciones + Seeds (inicio completo) |
| `npm run db:reset` | Destruir y recrear todo desde cero |

### Flujo de actualización

1. Crear migración: `cd database && npm run migrate:create -- nombre-descriptivo`
2. Escribir SQL en bloques `-- Up Migration` y `-- Down Migration`
3. Ejecutar: `npm run db:migrate`
4. Actualizar `schema/current-schema.sql` y esta documentación

---

## 6. Datos de Desarrollo (Seeds)

Los seeds proporcionan datos iniciales idempotentes para desarrollo. En el estado limpio del sistema, el seed garantiza únicamente la existencia de la cuenta administrativa global y 0 registros ficticios:

| Archivo | Datos | Idempotencia |
| :--- | :--- | :--- |
| `001_seed-users.sql` | 1 Administrador Singleton (`admin@cdevstudio.com`) | `ON CONFLICT (id) DO UPDATE` |
| `002_seed-clients.sql` | Limpio (0 empresas demo) | - |
| `003_seed-projects.sql` | Limpio (0 proyectos demo) | - |
| `004_seed-portal-data.sql` | Limpio (0 notificaciones/chat demo) | - |

---

## 7. Conexión desde Microservicios

```typescript
// Desde cualquier servicio en services/
import { query, getClient } from '../../database/connection.js';

// Query simple
const { rows } = await query<User>('SELECT * FROM auth.users WHERE email = $1', [email]);

// Transacción
const client = await getClient();
try {
  await client.query('BEGIN');
  // ... operaciones ...
  await client.query('COMMIT');
} catch (err) {
  await client.query('ROLLBACK');
  throw err;
} finally {
  client.release();
}
```
