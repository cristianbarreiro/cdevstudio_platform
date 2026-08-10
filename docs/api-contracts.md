# Contratos de API e Interoperabilidad (`docs/api-contracts.md`)

> **Especificación de Interfaces HTTP de los Microservicios de CDev Studio**

---

## 1. Auth API (`http://localhost:4001/api/v1/auth`)

| Método | Endpoint | Permiso | Descripción |
| :--- | :--- | :--- | :--- |
| `POST` | `/register` | Público | Registro de nuevos usuarios |
| `POST` | `/login` | Público | Autenticación y generación de JWT |
| `POST` | `/refresh` | Público | Rotación de Refresh Token |
| `GET` | `/me` | Autenticado | Obtener información del usuario actual |
| `GET` | `/users` | `admin` | Listar todos los usuarios del sistema |
| `PATCH` | `/users/:id/role` | `admin` | Modificar rol de un usuario (`admin`, `client`, `developer`) |

---

## 2. Projects API (`http://localhost:4002/api/v1/projects`)

| Método | Endpoint | Permiso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/projects` | Autenticado | Listar proyectos (filtrados automáticamente por cliente si el rol es `client`) |
| `GET` | `/projects/dashboard/kpis` | Autenticado | Cálculo en tiempo real de KPIs, inversión, velocidad y asignación de recursos |
| `GET` | `/projects/:id` | Autenticado | Detalle de proyecto por ID |
| `POST` | `/projects` | `admin` / `dev` | Crear nuevo proyecto |
| `PUT` | `/projects/:id` | `admin` / `dev` | Actualizar estado, progreso o presupuesto |
| `DELETE` | `/projects/:id` | `admin` | Eliminar proyecto |
| `POST` | `/projects/:id/deliverables` | `admin` / `dev` | Adjuntar un nuevo entregable al proyecto |

---

## 3. Clients API (`http://localhost:4003/api/v1/clients`)

| Método | Endpoint | Permiso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/clients` | Autenticado | Listar clientes corporativos |
| `GET` | `/clients/:id` | Autenticado | Detalle de perfil corporativo |
| `POST` | `/clients` | `admin` / `dev` | Registrar nuevo cliente |
| `PUT` | `/clients/:id` | `admin` / `dev` | Actualizar información impositiva o de contacto |
| `DELETE` | `/clients/:id` | `admin` | Desactivar o eliminar cliente |
