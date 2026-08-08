# Contexto Global del Proyecto para Inteligencia Artificial (`docs/ai-context.md`)

> **Ecosistema CDev Studio (`cdev-platform`)**  
> Documento maestro diseñado para consumo de modelos LLM (Google AI Studio, Gemini 1.5/2.0, Antigravity, GitHub Copilot, Cursor y asistentes de IA).

---

## 1. Misión del Proyecto y Visión General

**CDev Studio** es una plataforma tecnológica integral para la gestión de proyectos de desarrollo de software, servicios de consultoría e ingeniería a medida.

El repositorio `cdev-platform` actúa como el **superproyecto (repositorio padre)** que unifica y coordina los tres pilares front-end de la empresa:
1. **Landing Page (`apps/landing`)**: Cara pública de la empresa, captación de clientes y conversión.
2. **Portal Cliente (`apps/client-dashboard`)**: Plataforma SaaS interactiva para que los clientes monitoreen sus proyectos, facturas y archivos.
3. **Backoffice (`apps/backoffice`)**: Centro de mando interno para la gestión de clientes, proyectos, finanzas y operaciones.

---

## 2. Taxonomía de Módulos y Matriz de Responsabilidades

| Módulo | Ruta | Repositorio Original | Público Objetivo | Stack Principal |
| :--- | :--- | :--- | :--- | :--- |
| **Landing** | `apps/landing` | `cdev_landing.git` | Visitantes, Prospectos | React 19, Vite, Tailwind v4, Motion |
| **Client Dashboard** | `apps/client-dashboard` | `cdev_client_dashboard.git` | Clientes Contratados | React 19, Vite, Tailwind v4, Recharts |
| **Backoffice** | `apps/backoffice` | `cdev_backoffice.git` | Administradores, PMs | React 19, Vite, Tailwind v4, TanStack Table |

---

## 3. Reglas de Negocio Clave

1. **Ciclo de Vida de Lead a Cliente**:
   - Un usuario solicita presupuesto en `apps/landing`.
   - El equipo aprueba el prospecto en `apps/backoffice` y genera una cuenta.
   - El cliente accede a `apps/client-dashboard` con sus credenciales institucionales.
2. **Visibilidad de Datos y Seguridad**:
   - Los clientes **solo** ven información explícitamente vinculada a su `tenant_id` / `client_id`.
   - El personal interno en `backoffice` accede según su nivel RBAC (Admin, Developer, Auditor).
3. **Modelos de Cobro y Facturación**:
   - Moneda base en USD / ARS.
   - Hitos de entrega (Milestones) aprobados en `backoffice` liberan estados en `client-dashboard`.

---

## 4. Convenciones Tecnológicas y Guía de Estilo de Código

### A. Estructura de Componentes en React 19
- Usar exclusivamente **Functional Components** con TypeScript.
- Nombre de componentes en `PascalCase` (`ProjectCard.tsx`).
- Nombres de utilidades y hooks en `camelCase` (`useProjects.ts`, `formatCurrency.ts`).
- Exportaciones nombradas (`export const ProjectCard = ...`) en lugar de exportaciones por defecto, para mejorar refactorización con IA.

```tsx
import React from 'react';

interface ProjectCardProps {
  id: string;
  title: string;
  progress: number;
  status: 'active' | 'completed' | 'on_hold';
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ id, title, progress, status }) => {
  return (
    <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 backdrop-blur-md shadow-xl transition-all hover:border-indigo-500/50">
      <h3 className="text-xl font-bold text-white mb-2">{title}</h3>
      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
        <div className="bg-indigo-500 h-full transition-all duration-500" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
};
```

### B. Gestión de Estilos con TailwindCSS v4
- Usar clases de utilidad limpias combinadas con tokens de diseño unificados.
- Diseñar pensando en **Dark Mode por defecto** con detalles cromáticos en tonos Indigo, Cyan y Slate.
- Aplicar efectos de cristal (*glassmorphism*) utilizando `backdrop-blur` y bordes semitransparentes.

---

## 5. Directivas Estrictas para Agentes de IA

Cualquier modelo de IA que interprete este proyecto debe seguir estas directivas:

1. **NO alterar la arquitectura de submódulos**: Jamás proponer fusionar físicamente carpetas de `apps/` en un monorrepo tradicional sin submódulos a menos que el usuario lo solicite explícitamente.
2. **Respetar la independencia de paquetes**: Cada app tiene su propio `package.json`. Si se agrega una dependencia, debe agregarse en el `package.json` correspondiente a esa app.
3. **Comprobación de tipos**: Ante cualquier generación de código TS, garantizar que las interfaces estén completamente definidas y que no existan errores de `noImplicitAny`.
4. **Documentación Proactiva**: Al crear nuevos endpoints o contratos de comunicación, actualizar [`docs/api-contracts.md`](file:///c:/Users/crist/Documents/GitHub/cdevstudio_platform/docs/api-contracts.md).
