# CLAUDE.md

Contexto para Claude Code (u otra sesión de Claude) al trabajar en este repositorio.

## Qué es este proyecto

**automatizacion-it** es un sistema de **órdenes de pedido** con:
- **Frontend:** React + Vite + Tailwind, desplegado en **GitHub Pages**.
- **Backend:** **Supabase** (Postgres + Auth + RLS). Sin servidor propio: el
  frontend habla directo con Supabase usando la clave anónima (`anon key`),
  y la seguridad la impone Postgres con Row Level Security (RLS).

Todo el código (frontend y definición del backend en `supabase/schema.sql`)
vive en este mismo repositorio de GitHub — no hay nada fuera de git.

## Estructura

```
automatizacion-it/
├── supabase/schema.sql        # Tablas, roles, triggers y políticas RLS
├── src/
│   ├── lib/supabaseClient.js  # Cliente único de Supabase
│   ├── context/AuthContext.jsx# Sesión + perfil (public.usuarios) + rol
│   ├── utils/roles.js         # Constantes de roles/estados y helpers
│   ├── components/            # Navbar, Modal, StatCard, QRScanner, etc.
│   └── pages/                 # Ordenes, OrdenDetalle, Clientes, Inventario,
│                               # Usuarios, Formatos, Informes, Login
├── .github/workflows/deploy.yml # CI: build + deploy a GitHub Pages
└── .env / .env.example        # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
```

## Modelo de datos (Supabase)

Tablas principales: `usuarios` (perfil + rol, referencia a `auth.users`),
`clientes`, `productos` (inventario con cantidades), `formatos`, `ordenes`
(con `estado`: abierta → en_proceso → empacada → enviada → cerrada),
`orden_items` (productos de cada orden) y `orden_historial` (trazabilidad,
se llena automáticamente con un trigger cada vez que cambia `estado`).

Roles (`rol_usuario`): `administrador`, `operario`, `cliente`.
- **Solo el administrador** puede crear/editar/eliminar `clientes`,
  `productos` (inventario), `usuarios` y `formatos` (impuesto por RLS en
  Postgres, no solo en el frontend).
- **Administrador y operario** pueden crear y avanzar `ordenes`.
- **Cliente** solo ve (lectura) sus propias órdenes.

Cualquier cambio de esquema va en `supabase/schema.sql` (es idempotente,
se puede volver a correr completo sin duplicar nada) y se aplica pegándolo
en el SQL Editor de Supabase.

## Convenciones de código

- Nombres de variables, funciones, campos de formularios y comentarios en
  **español**, consistente con el resto del proyecto.
- Componentes funcionales de React con Hooks, sin clases.
- Tailwind para estilos; modo oscuro vía clase `dark` en `<html>`
  (toggle en `Navbar.jsx`).
- Cada página de "maestro" (Clientes, Inventario, Usuarios, Formatos) sigue
  el mismo patrón: tabla + modal de crear/editar + confirm antes de borrar.
  Si agregas una entidad nueva, replica ese patrón.
- El QR de una orden codifica su `numero_orden` (no el UUID interno) para
  que sea legible y fácil de verificar a simple vista si hace falta.

## Comandos

```bash
npm install       # instalar dependencias
npm run dev       # servidor local (http://localhost:5173)
npm run build     # build de producción -> carpeta dist/
npm run preview   # previsualizar el build
```

## Despliegue

- El push a `main` dispara `.github/workflows/deploy.yml`, que compila con
  Vite y publica `dist/` en GitHub Pages.
- El workflow necesita los **secrets** del repo (Settings → Secrets and
  variables → Actions): `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
- `vite.config.js` tiene `base: '/automatizacion-it/'` — si el repo cambia
  de nombre, hay que actualizar ese valor (y el `homepage` en package.json).

## Cosas a tener en cuenta / pendientes conocidos

- Las tablas de Supabase están pensadas para ser **reutilizadas por otras
  aplicaciones** del ecosistema (mismo backend, distintos frontends), así
  que cualquier cambio de esquema debe ser retrocompatible cuando sea
  posible, y coordinarse antes de renombrar o borrar columnas.
- Crear la cuenta de acceso de un usuario (fila en `auth.users`) hoy se
  hace manualmente desde el dashboard de Supabase (Authentication > Users);
  después se vincula su UUID en la pantalla de "Usuarios" de la app. Si se
  quiere automatizar el alta completa (crear cuenta + perfil en un solo
  paso), se necesita una Supabase Edge Function con la Service Role Key
  (nunca exponer esa key en el frontend).
- El lector de QR (`QRScanner.jsx`) requiere HTTPS o `localhost` para pedir
  permiso de cámara — GitHub Pages ya sirve por HTTPS, así que funciona en
  producción sin configuración extra.
- Los informes actuales exportan CSV en el navegador (sin backend extra).
  Si se necesitan PDFs con membrete, es un buen siguiente paso.
