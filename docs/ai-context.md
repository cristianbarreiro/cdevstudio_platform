# Contexto Global del Proyecto para Inteligencia Artificial (`docs/ai-context.md`)

> **Ecosistema CDev Studio (`cdev-platform`)**  
> Documento maestro diseñado para consumo de modelos LLM (Google AI Studio, Gemini 1.5/2.0, Antigravity, GitHub Copilot, Cursor).

---

## 1. Misión del Proyecto y Visión General

**CDev Studio** es una plataforma tecnológica integral compuesta por 3 aplicaciones front-end y 3 microservicios backend desacoplados.

### Frontends (`apps/`)
1. **Landing Page (`apps/landing`)**: Portal público comercial.
2. **Portal Cliente (`apps/client-dashboard`)**: Plataforma SaaS para clientes.
3. **Backoffice (`apps/backoffice`)**: Panel administrativo interno.

### Microservicios Backend (`services/`)
1. **`services/auth-api`** (`:4001`): Autenticación JWT, contraseñas bcrypt, roles (`admin`, `client`, `developer`).
2. **`services/projects-api`** (`:4002`): CRUD de proyectos, estados, hitos, entregables y cálculo de avance.
3. **`services/clients-api`** (`:4003`): CRM de empresas clientes y contactos.

---

## 2. Taxonomía de Módulos y Puertos

| Módulo / Servicio | Directorio | Puerto | Responsabilidad |
| :--- | :--- | :--- | :--- |
| **Auth API** | `services/auth-api` | `4001` | Identidad, JWT, RBAC |
| **Projects API** | `services/projects-api` | `4002` | Proyectos, Entregables, Avance |
| **Clients API** | `services/clients-api` | `4003` | Perfiles corporativos CRM |
| **Landing** | `apps/landing` | `3000` | Conversión pública |
| **Client Dashboard** | `apps/client-dashboard` | `3001` | Portal cliente |
| **Backoffice** | `apps/backoffice` | `3002` | Panel de gestión interna |

---

## 3. Directivas Estrictas para Agentes de IA

1. **Aislamiento de Microservicios**: Cada microservicio backend en `services/` tiene su propio `package.json`, `openapi.json`, `tsconfig.json` y `AGENTS.md`. No mezclar dependencias ni importar código directamente entre servicios vía rutas relativas (`import ... from '../../auth-api/...'` está **PROHIBIDO**).
2. **Manejo de Errores Estandarizado**: Retornar errores en formato RFC 7807 (Problem Details).
3. **TypeScript Estricto**: Cero uso de `any` en modelos backend DTOs ni controladores Express.
