# AGENTS.md - Database Layer (`database/`)

> **Capa de Persistencia PostgreSQL — CDev Studio**

---

## 1. Responsabilidades

- Gestión centralizada de la conexión a PostgreSQL mediante pool (`pg.Pool`).
- Evolución controlada del esquema vía migraciones SQL secuenciales (`node-pg-migrate`).
- Datos iniciales de desarrollo (seeds) idempotentes para arranque rápido.
- Snapshot declarativo del esquema actual para referencia de IAs y documentación.

## 2. Convenciones Estrictas para Migraciones

1. **Una migración = un cambio atómico**: No mezclar cambios de múltiples tablas o esquemas en una sola migración, salvo que sean parte de la misma unidad lógica.
2. **Siempre incluir rollback**: Cada migración SQL debe contener bloques `-- Up Migration` y `-- Down Migration` con la operación inversa completa.
3. **Naming secuencial**: `NNN_descripcion-kebab-case.sql` (ej: `009_add-projects-tags-table.sql`).
4. **SQL explícito**: No usar ORMs ni abstracciones. SQL puro con tipos PostgreSQL nativos.
5. **UUIDs como Primary Keys**: Todas las tablas usan `UUID DEFAULT gen_random_uuid()` como PK.
6. **Timestamps UTC**: Columnas `created_at` y `updated_at` como `TIMESTAMPTZ DEFAULT NOW()`.
7. **Schemas PostgreSQL**: Las tablas deben estar en su esquema correspondiente (`auth.*`, `projects.*`, `clients.*`).
8. **No modificar migraciones ya ejecutadas**: Si un cambio es necesario, crear una nueva migración que altere el esquema.
9. **Actualizar snapshot**: Tras agregar migraciones, actualizar `schema/current-schema.sql` con el resultado esperado.

## 3. Convenciones de Seeds

1. **Idempotentes**: Usar `ON CONFLICT DO NOTHING` o `INSERT ... WHERE NOT EXISTS` para que puedan ejecutarse múltiples veces.
2. **Solo datos de desarrollo**: Los seeds contienen datos demo/testing. Nunca incluir datos de producción.
3. **IDs determinísticos**: Los seeds usan IDs fijos (ej: `usr_admin_01`, `cli_acme_01`) para consistencia entre entornos.

## 4. Prohibiciones

- **PROHIBIDO** crear dependencias circulares entre esquemas PostgreSQL.
- **PROHIBIDO** usar el tipo `any` en TypeScript para resultados de query.
- **PROHIBIDO** ejecutar DDL (CREATE/ALTER/DROP) fuera de las migraciones versionadas.
- **PROHIBIDO** hacer queries directas a la BD desde el frontend; siempre vía microservicios.

## 5. Estructura del Directorio

```
database/
├── migrations/        # Migraciones SQL versionadas (secuenciales, con up+down)
├── seeds/             # Datos iniciales idempotentes (solo desarrollo)
├── schema/            # Snapshot del esquema actual (referencia rápida)
├── scripts/           # Utilidades (runner de seeds)
├── connection.ts      # Pool de conexión PostgreSQL exportable
├── package.json       # Dependencias: pg, node-pg-migrate, dotenv
├── tsconfig.json      # Configuración TypeScript
├── .env.example       # Plantilla de variables de conexión
├── AGENTS.md          # Este archivo
└── README.md          # Guía operativa para desarrolladores
```
