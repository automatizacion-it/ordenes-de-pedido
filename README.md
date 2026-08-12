# 📦 Automatización IT — Órdenes de Pedido

Sistema de gestión de clientes, inventario, usuarios y órdenes de envío con
trazabilidad y verificación por QR.

- **Frontend:** React + Vite + Tailwind → GitHub Pages
- **Backend:** Supabase (Postgres + Auth + Row Level Security)

## 1. Requisitos

- Node.js 18 o superior — https://nodejs.org
- Una cuenta gratuita en https://supabase.com
- Git y una cuenta de GitHub

## 2. Crear el backend en Supabase

1. Entra a https://supabase.com/dashboard y crea un **New Project**.
2. Ve a **SQL Editor** → pega todo el contenido de `supabase/schema.sql` → **Run**.
3. Ve a **Authentication → Users → Add user** y crea tu primer usuario
   (el que será administrador). Copia su **UUID**.
4. Vuelve al **SQL Editor** y ejecuta (reemplazando los valores):
   ```sql
   insert into public.usuarios (id, nombre, email, rol)
   values ('PEGA-AQUI-EL-UUID', 'Tu Nombre', 'tucorreo@dominio.com', 'administrador');
   ```
5. Ve a **Project Settings → API** y copia:
   - `Project URL`
   - `anon public` key

## 3. Configurar el proyecto localmente

```bash
cp .env.example .env
```
Edita `.env` y pega tu `Project URL` y `anon key`:
```
VITE_SUPABASE_URL=https://tuproyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-clave-anonima
```

```bash
npm install
npm run dev
```
Abre http://localhost:5173 e inicia sesión con el correo/contraseña del
usuario administrador que creaste en el paso 2.

## 4. Publicar en GitHub Pages

Ver la sección **"Comandos para subir a GitHub"** que Claude te dio en el
chat, o el archivo `CLAUDE.md`. En resumen:

1. Sube el código a GitHub (repo `automatizacion-it`).
2. En GitHub: **Settings → Pages → Source → GitHub Actions**.
3. En GitHub: **Settings → Secrets and variables → Actions** agrega:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Cada `git push` a `main` compila y publica automáticamente
   (`.github/workflows/deploy.yml`).
5. Tu app quedará en `https://TU-USUARIO.github.io/automatizacion-it/`.

## 5. Roles

| Rol            | Puede crear/editar clientes, inventario, usuarios, formatos | Puede crear/avanzar órdenes | Ve órdenes |
|----------------|:---:|:---:|:---:|
| Administrador  | ✅ | ✅ | Todas |
| Operario       | ❌ | ✅ | Todas |
| Cliente        | ❌ | ❌ | Solo las suyas |

## 6. Estructura

Ver `CLAUDE.md` para el detalle de arquitectura, convenciones y modelo de datos.
