# Estrategia de Base de Datos y Persistencia (`docs/database.md`)

> **Ecosistema CDev Studio**  
> Modelo de datos, aislamiento por esquemas, entidades y migraciones.

---

## 1. Modelo Entidad-Relación Conceptual

```mermaid
erDiagram
    USERS ||--o{ CLIENTS : "pertenece a (si es cliente)"
    CLIENTS ||--o{ PROJECTS : "posee"
    PROJECTS ||--o{ MILESTONES : "contiene"
    PROJECTS ||--o{ DELIVERABLES : "posee entregables"
    PROJECTS ||--o{ NOTES : "registra avance"

    USERS {
        uuid id PK
        string email
        string password_hash
        string name
        enum role "admin | client | developer"
        uuid client_id FK
    }

    CLIENTS {
        uuid id PK
        string company_name
        string industry
        string tax_id
        json contact_person
        enum status "active | lead | inactive"
    }

    PROJECTS {
        uuid id PK
        uuid client_id FK
        string name
        string description
        enum status "draft | in_progress | review | completed | archived"
        int progress_percentage
        numeric budget_usd
        timestamp start_date
        timestamp estimated_end_date
    }
```

---

## 2. Aislamiento por Esquemas de Base de Datos

1. **Esquema `auth`** (Consumido por `auth-api`):
   - Tablas `users`, `roles`, `refresh_tokens`.
2. **Esquema `projects`** (Consumido por `projects-api`):
   - Tablas `projects`, `milestones`, `deliverables`, `project_notes`.
3. **Esquema `clients`** (Consumido por `clients-api`):
   - Tablas `clients`, `company_profiles`, `contact_persons`.
