# Contratos de API e Interoperabilidad (`docs/api-contracts.md`)

> **Especificación de Interfaces HTTP de los Microservicios de CDev Studio**

---

## 1. Auth API (`http://localhost:4001/api/v1/auth`)

| Método | Endpoint | Permiso | Descripción |
| :--- | :--- | :--- | :--- |
| `POST` | `/register` | Público | Registro de nuevos usuarios normales (`client`, `developer`) |
| `POST` | `/login` | Público | Autenticación y generación de JWT (Administrador Singleton o Usuarios) |
| `POST` | `/refresh` | Público | Rotación de Refresh Token |
| `GET` | `/me` | Autenticado | Obtener información del usuario o administrador actual |
| `GET` | `/admin/profile` | `admin` | Obtener perfil del Administrador Singleton |
| `PUT` | `/admin/profile` | `admin` | Actualizar nombre, correo o contraseña del Administrador Singleton |
| `GET` | `/admin/dashboard` | `admin` | Métricas analíticas ejecutivas agregadas en tiempo real desde PostgreSQL |
| `GET` | `/users` | `admin` | Listar todos los usuarios normales registrados |
| `POST` | `/users` | `admin` | Crear usuario normal desde Backoffice (`client`, `developer`) |
| `PUT` | `/users/:id` | `admin` | Actualizar datos de un usuario normal |
| `DELETE` | `/users/:id` | `admin` | Eliminar un usuario normal del sistema |
| `PATCH` | `/users/:id/role` | `admin` | Modificar rol de un usuario normal (`client`, `developer`) |

---

## 2. Projects API (`http://localhost:4002/api/v1/projects`)

| Método | Endpoint | Permiso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/projects` | Autenticado | Listar proyectos (filtrados automáticamente por tenant si el rol es `client`) |
| `POST` | `/projects` | Autenticado | Crear nuevo proyecto |
| `GET` | `/projects/dashboard/kpis` | Autenticado | Cálculo en tiempo real de KPIs, inversión, velocidad y asignación desde PostgreSQL |
| `GET` | `/projects/portfolio/analytics` | Autenticado | Resumen de conteos por estado, hitos críticos y miembros de equipo |
| `GET` | `/projects/live-updates` | Autenticado | Feed cronológico de actividad y entregables en proyectos del cliente |
| `GET` | `/projects/deliverables` | Autenticado | Listar entregables asociados a los proyectos del cliente |
| `POST` | `/projects/:id/deliverables` | Autenticado | Adjuntar un nuevo entregable a un proyecto específico |
| `GET` | `/projects/requests` | Autenticado | Listar solicitudes de proyectos enviadas |
| `POST` | `/projects/requests` | Autenticado | Registrar una nueva solicitud de proyecto desde el portal |
| `GET` | `/projects/chat/messages` | Autenticado | Historial de mensajes del canal de comunicación del portal cliente |
| `POST` | `/projects/chat/messages` | Autenticado | Enviar nuevo mensaje de chat |
| `GET` | `/projects/notifications` | Autenticado | Listar notificaciones del cliente |
| `PUT` | `/projects/notifications/read-all` | Autenticado | Marcar todas las notificaciones como leídas |
| `PUT` | `/projects/notifications/:id/read` | Autenticado | Marcar notificación específica como leída |
| `GET` | `/projects/:id` | Autenticado | Detalle de proyecto por ID |
| `PUT` | `/projects/:id` | `admin` / `dev` | Actualizar estado, progreso o presupuesto |
| `DELETE` | `/projects/:id` | `admin` | Eliminar proyecto |

---

## 3. Clients API (`http://localhost:4003/api/v1/clients`)

| Método | Endpoint | Permiso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/clients` | Autenticado | Listar clientes corporativos |
| `GET` | `/clients/:id` | Autenticado | Detalle de perfil corporativo |
| `POST` | `/clients` | `admin` / `dev` | Registrar nuevo cliente |
| `PUT` | `/clients/:id` | `admin` / `dev` | Actualizar información impositiva o de contacto |
| `DELETE` | `/clients/:id` | `admin` | Desactivar o eliminar cliente |
