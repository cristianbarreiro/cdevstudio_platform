# Especificación de Arquitectura de Plataforma (`docs/architecture.md`)

> **CDev Studio Superproject Architecture**  
> Diseño de monorrepo híbrido, aislamiento de capas y estrategia de integración.

---

## 1. Visión General de la Arquitectura

`cdev-platform` implementa el patrón de **Monorrepo Híbrido Basado en Git Submodules**. Este enfoque resuelve el dilema clásico entre Monorrepo y Multirrepo:

```mermaid
graph TD
    Super[cdev-platform / Superproyecto] --> AppsDir[apps/]
    Super --> DocsDir[docs/]
    Super --> ScriptsDir[scripts/]

    AppsDir --> Landing[apps/landing -> cdev_landing.git]
    AppsDir --> ClientDash[apps/client-dashboard -> cdev_client_dashboard.git]
    AppsDir --> Backoffice[apps/backoffice -> cdev_backoffice.git]

    subgraph "Futura Extensión"
        ServicesDir[services/] -.-> AuthAPI[services/auth-api]
        ServicesDir -.-> ProjectsAPI[services/projects-api]
        ServicesDir -.-> ClientsAPI[services/clients-api]
    end
    Super -.-> ServicesDir
```

### Ventajas del Enfoque Híbrido
- **Autonomía Operativa**: Cada equipo de desarrollo puede clonar y trabajar únicamente en su aplicación (`cdev_landing.git`) sin sobrecargarse de código innecesario.
- **Orquestación Centralizada**: El repositorio padre `cdev-platform` mantiene las referencias exactas de las versiones compatibles de todo el sistema.
- **Seguridad y Permisos Fine-Grained**: Permite otorgar permisos de Git diferenciados por repositorio a clientes o contratistas externos.

---

## 2. Límites y Fronteras de Dominio

```
┌────────────────────────────────────────────────────────────────────────┐
│                          CDev Studio Ecosystem                         │
├───────────────────────┬────────────────────────┬───────────────────────┤
│     apps/landing      │  apps/client-dashboard │    apps/backoffice    │
│  (Portal Comercial)   │    (Portal Cliente)    │ (Gestión Operativa)   │
├───────────────────────┼────────────────────────┼───────────────────────┤
│ • Branding & UX       │ • Mis Proyectos        │ • CRM de Clientes     │
│ • Captación Leads     │ • Entregables          │ • Control Financiero  │
│ • Catálogo Servicios  │ • Soporte & Tickets    │ • Gestión de Proyectos│
│ • Formulario Contacto │ • Facturación Cliente  │ • Métricas Globales   │
└───────────────────────┴────────────────────────┴───────────────────────┘
```

---

## 3. Estrategia de Comunicación Inter-Aplicaciones

### A. Autenticación y Single Sign-On (SSO)
- Las aplicaciones comparten un dominio raíz (`.cdevstudio.com`).
- La autenticación emite un **JSON Web Token (JWT)** firmado centralmente, almacenado en HttpOnly Secure Cookies o en sesión compartida.
- Si un cliente inicia sesión en `landing`, es redirigido a `client-dashboard.cdevstudio.com` conservando la sesión activa.

### B. Comunicación HTTP & Eventos
- Ninguna app frontend lee o modifica archivos de otra app en tiempo de compilación o ejecución.
- Toda comunicación se realiza vía REST / GraphQL APIs mediante contratos OpenAPI estrictos.

---

## 4. Evolución Hacia Microservicios (`services/`)

En etapas de mayor madurez o escalabilidad de la startup, la arquitectura admite la incorporación de APIs independientes bajo la carpeta `services/`:

```
cdev-platform/
├── apps/
│   ├── landing/
│   ├── client-dashboard/
│   └── backoffice/
└── services/
    ├── auth-api/
    ├── projects-api/
    ├── clients-api/
    └── notifications-api/
```

### Reglas de Integración de `services/`
1. Cada servicio en `services/` puede montarse como un nuevo **Git Submodule** apuntando a su repositorio backend correspondiente (ej. `cdev_auth_api.git`).
2. La arquitectura frontend permanece **intacta**; solo cambiarán las variables de entorno de los frontends para apuntar a los nuevos dominios de APIs de producción.
