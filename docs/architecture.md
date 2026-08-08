# Especificación de Arquitectura de Plataforma (`docs/architecture.md`)

> **CDev Studio Superproject Architecture**  
> Diseño de monorrepo híbrido, capa de microservicios backend y estrategia de integración.

---

## 1. Visión General de la Arquitectura

`cdev-platform` implementa el patrón de **Monorrepo Híbrido con Capa de Servicios Desacoplada**:

```mermaid
graph TD
    Super[cdev-platform / Superproyecto] --> AppsDir[apps/]
    Super --> ServicesDir[services/]
    Super --> DocsDir[docs/]
    Super --> ScriptsDir[scripts/]

    AppsDir --> Landing[apps/landing]
    AppsDir --> ClientDash[apps/client-dashboard]
    AppsDir --> Backoffice[apps/backoffice]

    ServicesDir --> AuthAPI[services/auth-api :4001]
    ServicesDir --> ProjectsAPI[services/projects-api :4002]
    ServicesDir --> ClientsAPI[services/clients-api :4003]

    Backoffice -->|HTTP REST JWT| AuthAPI
    Backoffice -->|HTTP REST JWT| ProjectsAPI
    Backoffice -->|HTTP REST JWT| ClientsAPI

    ClientDash -->|HTTP REST JWT| AuthAPI
    ClientDash -->|HTTP REST JWT| ProjectsAPI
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
└───────────────────────┴────────────────────────┴───────────────────────┘
```

---

## 3. Matriz de Puertos y Servicios Backend

| Servicio | Puerto | Descripción | Autenticación |
| :--- | :--- | :--- | :--- |
| **`auth-api`** | `4001` | Emisión JWT, comprobación de roles, login, refresh tokens | Pública / Bearer JWT |
| **`projects-api`** | `4002` | Gestión de ciclo de vida de proyectos, hitos y entregables | Requiere Bearer JWT |
| **`clients-api`** | `4003` | Gestión CRM de clientes, contactos y métricas corporativas | Requiere Bearer JWT (Admin) |

---

## 4. Estrategia de Autenticación y RBAC

- **Controlador Centralizado (`auth-api`)**: Emite tokens firmados con roles `admin`, `client` o `developer`.
- **Inyección de Contexto**: Cada microservicio verifica el token JWT entrante en el header `Authorization: Bearer <token>` y filtra los recursos accesibles según el rol y el `clientId` del payload.
