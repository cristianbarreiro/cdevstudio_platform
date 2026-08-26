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
| `POST` | `/projects` | Autenticado | Crear nuevo proyecto (crea automáticamente la conversación y registra participantes) |
| `GET` | `/projects/dashboard/kpis` | Autenticado | Cálculo en tiempo real de KPIs, inversión, velocidad y asignación desde PostgreSQL |
| `GET` | `/projects/portfolio/analytics` | Autenticado | Resumen de conteos por estado, hitos críticos y miembros de equipo |
| `GET` | `/projects/live-updates` | Autenticado | Feed cronológico de actividad y entregables en proyectos del cliente |
| `GET` | `/projects/deliverables` | Autenticado | Listar entregables asociados a los proyectos del cliente |
| `POST` | `/projects/:id/deliverables` | Autenticado | Adjuntar un nuevo entregable a un proyecto específico |
| `GET` | `/projects/requests` | Autenticado | Listar solicitudes de proyectos enviadas |
| `POST` | `/projects/requests` | Autenticado | Registrar una nueva solicitud de proyecto desde el portal |
| `GET` | `/projects/admin/conversations` | `admin` | Inbox global de conversaciones de todos los proyectos ordenadas por actividad reciente |
| `GET` | `/projects/admin/conversations/unread-count` | `admin` | Contador global de mensajes no leídos para el administrador |
| `POST` | `/projects/conversations/:id/read` | Autenticado | Marcar conversación como leída y actualizar `last_read_at` en PostgreSQL |
| `GET` | `/projects/:projectId/conversation` | Autenticado | Obtener o garantizar la conversación principal del proyecto |
| `GET` | `/projects/conversations/:id/messages` | Autenticado | Historial paginado de mensajes persistentes de la conversación |
| `POST` | `/projects/conversations/:id/messages` | Autenticado | Enviar nuevo mensaje a la conversación y difundir vía WebSocket |
| `GET` | `/projects/conversations/:id/participants` | Autenticado | Listar participantes reales de la conversación (Admin, Clientes, Developers) |
| `GET` | `/projects/conversations/:id/eligible-participants` | Autenticado | Listar usuarios elegibles dentro de la misma empresa para agregar |
| `POST` | `/projects/conversations/:id/participants` | Autenticado | Agregar usuario a la conversación con validación multi-tenant |
| `DELETE` | `/projects/conversations/:id/participants/:participantId` | Autenticado | Remover participante (bloquea remoción del Administrador Global) |
| `GET` | `/projects/notifications` | Autenticado | Listar notificaciones del cliente |
| `PUT` | `/projects/notifications/read-all` | Autenticado | Marcar todas las notificaciones como leídas |
| `PUT` | `/projects/notifications/:id/read` | Autenticado | Marcar notificación específica como leída |
| `GET` | `/projects/:id` | Autenticado | Detalle de proyecto por ID |
| `PUT` | `/projects/:id` | `admin` / `dev` | Actualizar estado, progreso o presupuesto |
| `DELETE` | `/projects/:id` | `admin` | Eliminar proyecto |

### Protocolo WebSocket en Tiempo Real (`ws://localhost:4002/ws?token=<JWT>`)

| Evento Cliente $\rightarrow$ Servidor | Payload | Descripción |
| :--- | :--- | :--- |
| `join_conversation` | `{ type: "join_conversation", conversationId: string }` | Unirse a la sala de conversación tras verificar autorización |
| `leave_conversation` | `{ type: "leave_conversation", conversationId: string }` | Abandonar la sala de conversación |
| `send_message` | `{ type: "send_message", conversationId: string, content: string }` | Persistir mensaje en PostgreSQL y emitir a todos en la sala |
| `typing` | `{ type: "typing", conversationId: string, isTyping: boolean }` | Emitir evento efímero de escritura |

| Evento Servidor $\rightarrow$ Cliente | Payload | Descripción |
| :--- | :--- | :--- |
| `authenticated` | `{ type: "authenticated", user: { id, email, role } }` | Confirmación de autenticación JWT exitosa |
| `new_message` | `{ type: "new_message", conversationId, message: MessageDTO }` | Nuevo mensaje recibido y persistido en la conversación |
| `participant_added` | `{ type: "participant_added", conversationId, participant: ParticipantDTO }` | Notificación de nuevo participante agregado |
| `participant_removed` | `{ type: "participant_removed", conversationId, participantId }` | Notificación de participante removido |
| `user_typing` | `{ type: "user_typing", conversationId, user, isTyping }` | Indicador de escritura efímero |

---

## 3. Clients API (`http://localhost:4003/api/v1/clients`)

| Método | Endpoint | Permiso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/clients` | Autenticado | Listar clientes corporativos |
| `GET` | `/clients/:id` | Autenticado | Detalle de perfil corporativo |
| `POST` | `/clients` | `admin` / `dev` | Registrar nuevo cliente |
| `PUT` | `/clients/:id` | `admin` / `dev` | Actualizar información impositiva o de contacto |
| `DELETE` | `/clients/:id` | `admin` | Desactivar o eliminar cliente |
