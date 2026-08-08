# AGENTS.md - Projects API (`services/projects-api`)

> **Microservicio Backend de Gestión de Proyectos y Entregables**

---

## 1. Responsabilidades
- CRUD de proyectos (`draft`, `in_progress`, `review`, `completed`, `archived`).
- Filtrado inteligente por cliente (usuarios con rol `client` solo deben recibir sus propios proyectos).
- Gestión de hitos (*milestones*) y entregables (*deliverables*).

## 2. Convenciones
- Toda modificación de progreso debe recalcular el estado y fecha estimada del proyecto.
- Mantener la especificación `openapi.json` en sincronía con cualquier ruta nueva.
