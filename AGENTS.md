# AGENTS.md - System & AI Agent Directives

> **Plataforma CDev Studio (`cdev-platform`)**  
> Contexto global, reglas de arquitectura monorrepo híbrido y directivas de desarrollo para asistentes e IAs.

---

## 1. Contexto Global del Proyecto

`cdev-platform` es el repositorio padre (**superproyecto**) de **CDev Studio**. Funciona como núcleo de gobernanza arquitectónica, centralización de documentación técnica y contexto unificado para IA.

El ecosistema está compuesto por dos capas principales:

1. **Aplicaciones Front-end (`apps/`)**:
   - **`apps/landing`**: Portal público, landing page comercial y captación de leads.
   - **`apps/client-dashboard`**: Portal cliente para seguimiento de proyectos, entregables y soporte.
   - **`apps/backoffice`**: Panel de administración interno para gestión operativa y CRM de clientes.

2. **Servicios Backend Desacoplados (`services/`)**:
   - **`services/auth-api`** (Puerto 4001): Autenticación JWT, emisión de tokens y control de roles RBAC (`admin`, `client`, `developer`).
   - **`services/projects-api`** (Puerto 4002): CRUD de proyectos, hitos, entregables y estados.
   - **`services/clients-api`** (Puerto 4003): Gestión CRM de clientes corporativos y perfiles.

---

## 2. Principios de Arquitectura Monorrepo Híbrido

1. **Aislamiento de Aplicaciones**: Cada aplicación en `apps/` es un repositorio Git independiente con su propio historial, versiones y pipeline de CI/CD.
2. **Punteros de Commit Explícitos**: El superproyecto `cdev-platform` rastrea hashes específicos de commits de cada submódulo, garantizando la compatibilidad entre versiones del ecosistema.
3. **No Romper la Independencia**: No crear dependencias cruzadas directas por ruta de archivos relativa entre submódulos (ej: `import x from '../../landing/src/...'` está **ESTRICTAMENTE PROHIBIDO**).
4. **Comunicación Vía APIs/Contratos**: Toda interacción entre aplicaciones debe ser mediante APIs públicas REST/GraphQL/gRPC o tipos compartidos documentados en `docs/api-contracts.md`.

---

## 3. Directivas de Trabajo para Agentes de IA

Cualquier asistente de IA (Antigravity, Gemini, Copilot, Cursor, etc.) que trabaje en esta plataforma debe cumplir las siguientes reglas:

### A. Contexto de Edición
- Al realizar modificaciones dentro de un submódulo (`apps/<app_name>`), recuerda que estás modificando el repositorio hijo.
- **Jamás hacer commits parciales** en el repositorio padre sin antes haber comiteado los cambios en la rama correspondiente del repositorio hijo.
- Antes de proponer cambios, consultar la documentación de arquitectura en [`docs/architecture.md`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/docs/architecture.md) y [`docs/ai-context.md`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/docs/ai-context.md).

### B. Estándar de Código
- **Framework Core**: React 19 + TypeScript.
- **Build Tool**: Vite / Bun.
- **Estilos**: TailwindCSS v4 + Lucide Icons + Motion (Framer Motion).
- **Tipado**: TypeScript estricto. Prohibido usar `any`. Definir interfaces claras y exportables.
- **Diseño**: Mantener una estética visual impecable, moderna (dark mode, glassmorphism, microanimaciones fluidas).

### C. Verificación y Calidad
- Tras modificar código dentro de una aplicación, ejecutar `npm run lint` o `tsc --noEmit` y `npm run build` en el contexto de esa app específica para asegurar cero errores de compilación.
- Verificar que el estado de los submódulos permanezca limpio (`git status`) antes de registrar actualizaciones de punteros en el superproyecto.

---

## 4. Estructura de Documentación de IA

- **Visión General e Integración de IA**: [`docs/ai-context.md`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/docs/ai-context.md)
- **Arquitectura de Monorrepo Híbrido**: [`docs/architecture.md`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/docs/architecture.md)
- **Estrategia de Base de Datos y Datos**: [`docs/database.md`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/docs/database.md)
- **Contratos de API e Interoperabilidad**: [`docs/api-contracts.md`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/docs/api-contracts.md)
- **Sistema de Diseño Visual**: [`docs/design-system.md`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/docs/design-system.md)
