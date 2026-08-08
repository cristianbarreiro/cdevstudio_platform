# CDev Studio Platform (`cdev-platform`)

> **Plataforma Tecnológica CDev Studio - Monorrepo Híbrido & Microservicios Desacoplados**  
> Repositorio Núcleo de Gobernanza, Contexto de IA y Orquestación Global.

---

## 📌 Visión General del Ecosistema

**CDev Studio** es una plataforma tecnológica escalable estructurada en dos capas principales:

1. **Aplicaciones Front-end (`apps/`)**: Tres aplicaciones independientes gestionadas mediante **Git Submodules**.
2. **Servicios Backend (`services/`)**: Tres microservicios independientes construidos con **TypeScript + Express**, validados con **Zod** y protegidos con **JWT / RBAC**.

```
cdev-platform/
├── apps/
│   ├── landing/           # Landing Page & Portal Comercial (:3000) [Submódulo Git]
│   ├── client-dashboard/  # Portal de Clientes SaaS (:3001) [Submódulo Git]
│   └── backoffice/        # Panel de Administración Interno (:3002) [Submódulo Git]
│
├── services/
│   ├── auth-api/          # Microservicio de Autenticación, JWT & RBAC (:4001)
│   ├── projects-api/      # Microservicio de Proyectos, Entregables e Hitos (:4002)
│   └── clients-api/       # Microservicio CRM de Empresas Clientes (:4003)
│
├── docs/                  # Documentación Técnica & Fuente de Verdad del Sistema
│   ├── ai-context.md      # Contexto Maestro para LLMs (Gemini, Antigravity, Copilot, Cursor)
│   ├── architecture.md    # Especificación de Arquitectura y Puertos
│   ├── database.md        # Modelo Entidad-Relación y Esquemas de Base de Datos
│   ├── api-contracts.md   # Especificación OpenAPI 3.0 & Contratos de APIs
│   └── design-system.md   # Tokens de Diseño Visual & Estética UI
│
├── scripts/               # Scripts de Automatización Multi-Plataforma (Bash & PowerShell)
│   ├── setup.sh (.ps1)    # Setup inicial & clonación recursiva de submódulos
│   ├── sync-submodules.sh # Sincronización de ramas y punteros
│   └── check-health.sh    # Diagnóstico de salud y estado de Git
│
├── AGENTS.md              # Directivas globales de desarrollo y gobernanza para IAs
├── README.md              # Manual operativo principal para desarrolladores
├── .gitmodules            # Mapeo oficial de submódulos Git
├── .env.example           # Plantilla global de variables de entorno
└── .editorconfig          # Reglas de formateo universal
```

---

## 🌐 Matriz de Aplicaciones y Servicios Backend

| Módulo / Servicio | Ruta | Puerto | Tipo | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| **Landing Page** | `apps/landing` | `3000` | Frontend | Portal comercial público y captación de leads |
| **Client Dashboard** | `apps/client-dashboard` | `3001` | Frontend | Portal interactivo para clientes |
| **Backoffice** | `apps/backoffice` | `3002` | Frontend | Panel de control interno y CRM operativo |
| **Auth API** | `services/auth-api` | `4001` | Backend | Autenticación JWT, contraseñas bcrypt, RBAC (`admin`, `client`, `developer`) |
| **Projects API** | `services/projects-api` | `4002` | Backend | CRUD de proyectos, hitos, entregables y progreso |
| **Clients API** | `services/clients-api` | `4003` | Backend | CRM corporativo de empresas y contactos |

---

## 🚀 Guía de Inicio Rápido

### 1. Clonar la Plataforma con Submódulos

```bash
git clone --recurse-submodules https://github.com/cristianbarreiro/cdevstudio_platform.git cdev-platform
cd cdev-platform
```

*(Si se clonó sin `--recurse-submodules`, ejecutar: `git submodule update --init --recursive`)*.

### 2. Configurar Variables de Entorno

Copiar la plantilla global `.env.example` para configurar los puertos y secretos JWT:

```bash
cp .env.example .env
```

### 3. Iniciar los Microservicios Backend

Para ejecutar un microservicio en modo desarrollo con recarga automática:

```bash
# Auth API (Puerto 4001)
cd services/auth-api
npm install
npm run dev

# Projects API (Puerto 4002)
cd services/projects-api
npm install
npm run dev

# Clients API (Puerto 4003)
cd services/clients-api
npm install
npm run dev
```

---

## 🛠️ Workflows de Git y Submódulos

### Modificar una Aplicación Frontend (`apps/landing`, `apps/client-dashboard`, `apps/backoffice`)

1. Entrar a la carpeta de la app:
   ```bash
   cd apps/landing
   git checkout main
   git pull origin main
   ```
2. Realizar cambios y comitear en el repositorio hijo:
   ```bash
   git add .
   git commit -m "feat: agrega nueva funcionalidad"
   git push origin main
   ```
3. Registrar la actualización de versión en el superproyecto (`cdev-platform`):
   ```bash
   cd ../..
   git add apps/landing
   git commit -m "chore(landing): actualizar puntero de submódulo"
   git push origin main
   ```

---

## 📜 Gobernanza de Documentación (Regla de Oro)

Cualquier cambio arquitectónico, incorporación de endpoints, servicios o modificación de carpetas debe ser **reflejado de inmediato en la documentación**:

- **[`AGENTS.md`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/AGENTS.md)**: Contexto y reglas para IAs.
- **[`README.md`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/README.md)**: Guía operativa para desarrolladores.
- **[`docs/`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/docs/)**: Especificaciones técnicas (`architecture.md`, `database.md`, `api-contracts.md`, `ai-context.md`, `design-system.md`).

---

## ⚖️ Licencia y Propiedad

© CDev Studio. Todos los derechos reservados.
