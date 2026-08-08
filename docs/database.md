# Estrategia de Base de Datos y Persistencia (`docs/database.md`)

> **Ecosistema CDev Studio**  
> Modelo de datos, estrategia de aislamiento, migraciones y gobernanza.

---

## 1. Estrategia de Persistencia: Database-per-Service vs Shared DB

Para equilibrar la simplicidad inicial (fase Startup) con la escalabilidad futura (fase Enterprise), se adopta un enfoque de **Aislamiento Lógico Escalable**:

```
                              ┌─────────────────────────┐
                              │  Base de Datos Core     │
                              │  (PostgreSQL / Supabase)│
                              └────────────┬────────────┘
                                           │
         ┌─────────────────────────────────┼─────────────────────────────────┐
         │                                 │                                 │
┌────────┴─────────┐              ┌────────┴─────────┐              ┌────────┴─────────┐
│ Schema: public   │              │ Schema: clients  │              │ Schema: internal │
│ (Leads, Landing) │              │ (Dashboard Data) │              │ (Backoffice Data)│
└──────────────────┘              └──────────────────┘              └──────────────────┘
```

### Principios de Aislamiento de Esquemas
1. **Esquema `public` / `marketing`**: Leads de landing page, solicitudes de cotización, suscripciones a newsletter.
2. **Esquema `clients`**: Perfiles de clientes, proyectos asignados, hitos, tickets de soporte y comprobantes.
3. **Esquema `internal` / `admin`**: Auditoría interna, márgenes financieros, configuraciones de roles de usuarios administrativos.

---

## 2. Gobernanza de Migraciones

- Todas las migraciones de base de datos son **declarativas y versionadas** mediante ORM (Prisma / Drizzle) o herramientas de migración (Flyway / Liquibase).
- Se prohíbe la modificación directa de tablas en entornos de Staging o Producción sin un script de migración revisado en código.

```sql
-- Ejemplo de script de migración versionado V1_0_2__create_projects_table.sql
CREATE TABLE IF NOT EXISTS clients.projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES clients.profiles(id),
    name VARCHAR(255) NOT NULL,
    status VARCHAR(50) DEFAULT 'draft',
    budget_usd NUMERIC(12, 2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

---

## 3. Estrategia de Caching y Desempeño

- **Redis Caching Layer**: Cacheo de sesiones de usuario, tokens JWT invalidados y respuestas de lecturas frecuentes de landing/proyectos.
- **Replicas de Lectura**: Soporte para balancear consultas analíticas complejas de Backoffice hacia réplicas de lectura secundarias para no impactar las transacciones de los clientes.
