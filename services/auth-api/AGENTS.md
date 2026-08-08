# AGENTS.md - Auth API (`services/auth-api`)

> **Microservicio de Autenticación y Permisos RBAC**

---

## 1. Responsabilidades
- Emisión y validación de tokens JWT (`accessToken` expira en 1h, `refreshToken` expira en 7d).
- Control de acceso basado en roles (`admin`, `client`, `developer`).
- Cifrado seguro de contraseñas con `bcryptjs`.
- Proveer los middlewares de verificación de sesión y permisos a otros servicios o ruteadores.

## 2. Convenciones
- Los usuarios con rol `client` deben incluir opcionalmente su `clientId` en el token para filtrado automático.
- Jamás retornar el atributo `passwordHash` en respuestas JSON.
- Mantener la especificación `openapi.json` actualizada ante cualquier nuevo endpoint.
