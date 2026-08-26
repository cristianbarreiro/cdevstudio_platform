# Sistema de Diseño Visual y UX (`docs/design-system.md`)

> **Guía de Estilo Visual CDev Studio**

---

## 1. Identidad Visual y Estética Premium

El diseño de **CDev Studio** está guiado por la elegancia futurista, minimalismo funcional y alto impacto visual:

- **Paleta Base**: Slate Oscuro (`#0f172a`, `#020617`), Indigo Profundo (`#4f46e5`), Cyan Neón (`#06b6d4`).
- **Efectos de Elevación**: Glassmorphism (`backdrop-blur-xl`, bordes semi-transparentes `border-white/10`).
- **Tipografía**: Font sans-serif limpia y moderna (`Inter`, `Outfit` o `Roboto`).

---

## 2. Tokens de Diseño (CSS / Tailwind v4)

```css
:root {
  --color-bg-primary: #020617;
  --color-bg-surface: #0f172a;
  --color-brand-primary: #6366f1;
  --color-brand-accent: #06b6d4;
  
  --radius-card: 1.25rem;
  --glass-border: 1px solid rgba(255, 255, 255, 0.08);
  --glass-bg: rgba(15, 23, 42, 0.75);
}
```

---

## 3. Microanimaciones e Interacciones

- **Hover Effects**: Transiciones suaves (`transition-all duration-300 ease-out`) con ligero escalado (`hover:scale-[1.02]`) y brillo en bordes (`hover:border-indigo-500/50`).
- **Estados de Carga**: Skeletons animados (`animate-pulse`) en lugar de spinners genéricos bloqueantes.
- **Interacción de Botones**: Animación de presión (*active state*) mediante `Motion` (Framer Motion) o CSS transforms.

---

## 4. Reutilización de Componentes entre Aplicaciones

Para compartir componentes UI (botones, modales, tarjetas) entre `landing`, `client-dashboard` y `backoffice`:

1. **Corto Plazo**: Cada aplicación implementa los tokens definidos en este documento manteniendo consonancia de diseño.
2. **Largo Plazo**: Extraer los componentes compartidos a un paquete interno privado/npm (`@cdevstudio/ui`), permitiendo que cada app consuma el paquete sin acoplamiento de archivos locales.

---

## 5. Internacionalización (i18n) & Localización

1. **Reactividad Sin Recargas**: El cambio de idioma es 100% reactivo mediante React Context (`LanguageContext`), evitando `window.location.reload()`.
2. **Persistencia Dual**: La preferencia se almacena en `localStorage` (`cdev_backoffice_language_pref`, `cdev_language`) y sincroniza el atributo `<html lang="...">`.
3. **Formatters Locale-Aware**: Moneda (`Intl.NumberFormat`), fechas (`Intl.DateTimeFormat`) y números son formateados de acuerdo con la localización activa.
4. **Estructura de Diccionarios**: Esquema por namespaces jerárquicos (`nav.*`, `auth.*`, `dashboard.*`, `users.*`, `crm.*`, `projects.*`, `chat.*`, `billing.*`, `tickets.*`, `reports.*`, `settings.*`, `common.*`).
