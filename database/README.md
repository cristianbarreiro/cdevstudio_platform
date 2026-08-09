# CDev Studio — Capa de Base de Datos (`database/`)

> **PostgreSQL + node-pg-migrate** — Persistencia versionada y controlada para la plataforma CDev Studio.

---

## 📋 Requisitos Previos

- **PostgreSQL 15+** instalado y corriendo en `localhost:5432`.
- **Node.js 20+** y npm.

### Opción A: PostgreSQL instalado localmente

1. Crear la base de datos y el usuario:
   ```sql
   CREATE USER cdevstudio WITH PASSWORD 'cdevstudio_dev';
   CREATE DATABASE cdevstudio OWNER cdevstudio;
   GRANT ALL PRIVILEGES ON DATABASE cdevstudio TO cdevstudio;
   ```

### Opción B: Docker (recomendado para desarrollo)

```bash
docker run -d \
  --name cdevstudio-postgres \
  -e POSTGRES_USER=cdevstudio \
  -e POSTGRES_PASSWORD=cdevstudio_dev \
  -e POSTGRES_DB=cdevstudio \
  -p 5432:5432 \
  postgres:17-alpine
```

---

## ⚡ Inicio Rápido

```bash
# 1. Instalar dependencias
cd database
npm install

# 2. Configurar conexión (copiar y editar si es necesario)
cp .env.example .env

# 3. Ejecutar migraciones + seeds en un solo paso
npm run db:setup
```

O desde la raíz del monorrepo:
```bash
npm run db:setup
```

---

## 🔧 Comandos Disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run migrate:up` | Ejecuta todas las migraciones pendientes |
| `npm run migrate:down` | Revierte la última migración ejecutada |
| `npm run migrate:redo` | Revierte y re-ejecuta la última migración |
| `npm run migrate:create -- <nombre>` | Crea un nuevo archivo de migración |
| `npm run seed` | Ejecuta todos los seeds de datos iniciales |
| `npm run db:setup` | Migraciones + Seeds (inicio completo) |
| `npm run db:reset` | Destruye y recrea todo desde cero |
| `npm run schema:dump` | Genera snapshot del esquema actual en `schema/current-schema.sql` |

---

## 📂 Estructura

```
database/
├── migrations/           # Migraciones SQL versionadas (secuenciales)
│   ├── 001_create-schemas.sql
│   ├── 002_auth-users-table.sql
│   ├── 003_auth-refresh-tokens-table.sql
│   ├── 004_clients-tables.sql
│   ├── 005_projects-tables.sql
│   ├── 006_projects-milestones-table.sql
│   ├── 007_projects-deliverables-table.sql
│   └── 008_projects-notes-table.sql
├── seeds/                # Datos iniciales de desarrollo
│   ├── 001_seed-users.sql
│   ├── 002_seed-clients.sql
│   └── 003_seed-projects.sql
├── schema/               # Snapshot del esquema (referencia rápida)
│   └── current-schema.sql
├── scripts/              # Utilidades
│   └── run-seeds.ts
├── connection.ts         # Pool de conexión exportable
├── package.json
├── tsconfig.json
├── .env.example
├── AGENTS.md             # Directivas para IAs
└── README.md             # Este archivo
```

---

## 🏗️ Crear una Nueva Migración

```bash
cd database
npm run migrate:create -- add-invoices-table
```

Esto genera un archivo `migrations/NNN_add-invoices-table.sql` con la plantilla:

```sql
-- Up Migration

-- Down Migration
```

Completa ambas secciones y ejecuta `npm run migrate:up`.

---

## 🔗 Conexión desde un Microservicio

```typescript
import { query, getClient } from '../../database/connection.js';

// Consulta simple
const { rows } = await query('SELECT * FROM auth.users WHERE email = $1', ['admin@cdevstudio.com']);

// Transacción
const client = await getClient();
try {
  await client.query('BEGIN');
  await client.query('INSERT INTO projects.projects ...');
  await client.query('COMMIT');
} catch (err) {
  await client.query('ROLLBACK');
  throw err;
} finally {
  client.release();
}
```

---

## 📐 Esquemas PostgreSQL

La base de datos `cdevstudio` contiene 3 esquemas aislados por dominio:

| Esquema | Servicio Consumidor | Tablas |
| :--- | :--- | :--- |
| `auth` | `services/auth-api` | `users`, `refresh_tokens` |
| `clients` | `services/clients-api` | `companies` |
| `projects` | `services/projects-api` | `projects`, `milestones`, `deliverables`, `project_notes` |

---

## ⚠️ Reglas Importantes

1. **No modificar migraciones ya ejecutadas** — crear migraciones nuevas para cambios.
2. **Seeds son idempotentes** — se pueden ejecutar múltiples veces sin duplicar datos.
3. **Actualizar `schema/current-schema.sql`** después de agregar migraciones.
4. **Actualizar `docs/database.md`** tras cambios en el modelo de datos.
