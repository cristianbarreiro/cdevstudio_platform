# Contratos de API e Interoperabilidad (`docs/api-contracts.md`)

> **Especificación de Interfaces y Protocolos de Comunicación CDev Studio**

---

## 1. Estándar de API RESTful

Todas las interfaces de programación expuestas o consumidas por los frontends deben cumplir el estándar **REST OpenAPI 3.0**:

- **Prefijo Global de Versión**: `/api/v1/`
- **Formato de Payload**: JSON UTF-8
- **Autenticación**: `Authorization: Bearer <jwt_token>`

---

## 2. Definición de Endpoints Principales

### A. Dominio de Leads (`apps/landing`)
- `POST /api/v1/leads`: Registro de prospecto desde el formulario de contacto.
- `GET /api/v1/services`: Catálogo público de servicios ofrecidos.

### B. Dominio del Cliente (`apps/client-dashboard`)
- `GET /api/v1/client/projects`: Lista de proyectos activos del cliente autenticado.
- `GET /api/v1/client/projects/:id/milestones`: Detalle de hitos y entregables.
- `GET /api/v1/client/invoices`: Facturas y comprobantes emitidos.

### C. Dominio Administrativo (`apps/backoffice`)
- `GET /api/v1/admin/leads`: Gestión de prospectos para conversión.
- `POST /api/v1/admin/projects`: Creación y asignación de un nuevo proyecto.
- `PATCH /api/v1/admin/projects/:id/status`: Actualización de estado operativo.

---

## 3. Estándar de Errores (RFC 7807)

Los errores de API deben retornar la estructura estandarizada **Problem Details**:

```json
{
  "type": "https://api.cdevstudio.com/errors/invalid-project-status",
  "title": "Estado de proyecto inválido",
  "status": 400,
  "detail": "El estado 'in_review' no es una transición válida desde 'completed'.",
  "instance": "/api/v1/admin/projects/prj_928347/status",
  "code": "ERR_INVALID_TRANSITION"
}
```

---

## 4. Compartición de Tipos TypeScript (DTOs)

Para evitar la duplicación de código sin romper el aislamiento de Git Submodules:
- Los contratos e interfaces TypeScript comunes se mantienen documentados centralmente en este archivo o en un paquete publicado de tipos npm (ej: `@cdevstudio/types`).
