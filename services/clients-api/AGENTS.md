# AGENTS.md - Clients API (`services/clients-api`)

> **Microservicio Backend CRM de Gestión de Clientes**

---

## 1. Responsabilidades
- Registro y mantención de perfiles corporativos de clientes (`CompanyProfile`, `ContactPerson`).
- Control de operaciones administrativas mediante verificación del rol `admin` o `developer`.

## 2. Convenciones
- Mantener la confidencialidad de datos impositivos (`taxId`) e historial de facturación.
- Sincronizar cambios de endpoints con el archivo `openapi.json`.
