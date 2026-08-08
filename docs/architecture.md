# Especificación de Arquitectura de Plataforma (`docs/architecture.md`)

> **CDev Studio Superproject Architecture**  
> Diseño de monorrepo híbrido, navegación desacoplada y capa de microservicios backend.

---

## 1. Visión General de la Arquitectura

`cdev-platform` implementa una arquitectura SaaS basada en **Monorrepo Híbrido con Capa de Servicios Desacoplada y Navegación Externa Inter-Aplicaciones**:

```mermaid
graph TD
    subgraph "Capa Frontend (apps/)"
        Landing[apps/landing :3000] -->|Navegación Externa via VITE_CLIENT_DASHBOARD_URL| ClientDash[apps/client-dashboard :3001]
        Backoffice[apps/backoffice :3002]
    end

    subgraph "Capa Backend Services (services/)"
        AuthAPI[services/auth-api :4001]
        ProjectsAPI[services/projects-api :4002]
        ClientsAPI[services/clients-api :4003]
    end

    ClientDash -->|HTTP REST JWT| AuthAPI
    ClientDash -->|HTTP REST JWT| ProjectsAPI

    Backoffice -->|HTTP REST JWT| AuthAPI
    Backoffice -->|HTTP REST JWT| ProjectsAPI
    Backoffice -->|HTTP REST JWT| ClientsAPI
```

---

## 2. Flujo de Navegación e Integración Landing ↔ Dashboard

```
┌────────────────────────────────────────────────────────┐
│               CDev Landing (Público)                   │
│               https://cdevstudio.com                   │
│                                                        │
│  [ Navbar ]                                            │
│  • Inicio  • Servicios  • Proyectos                    │
│  • [Portal Clientes] ───┐                              │
└─────────────────────────┼──────────────────────────────┘
                          │
                          │ Redirección Desacoplada
                          │ (VITE_CLIENT_DASHBOARD_URL)
                          ▼
┌────────────────────────────────────────────────────────┐
│             CDev Client Dashboard (Privado)            │
│             https://dashboard.cdevstudio.com           │
│                                                        │
│  [ Autenticación JWT / Proyectos Asignados ]           │
└────────────────────────────────────────────────────────┘
```

### Reglas de Integración entre Frontends
1. **Desacoplamiento Total**: Las aplicaciones no comparten componentes por importación relativa de archivos en tiempo de compilación.
2. **Configuración por Entorno**: La URL del portal privado se define mediante `VITE_CLIENT_DASHBOARD_URL`:
   - **Desarrollo**: `http://localhost:3001`
   - **Staging**: `https://staging-dashboard.cdevstudio.com`
   - **Producción**: `https://dashboard.cdevstudio.com`
3. **Consistencia de Marca**: Misma paleta cromática (Dark mode Slate/Indigo/Cyan), tipografía sans-serif y tokens de diseño glassmorphism compartidos en `docs/design-system.md`.
