-- =====================================================================
-- AUTOMATIZACION-IT · Esquema de base de datos (Supabase / Postgres)
-- Proyecto: Órdenes de Pedido
-- =====================================================================
-- Cómo usar: Supabase Dashboard > SQL Editor > pega este archivo > Run.
-- Se puede ejecutar de nuevo sin duplicar gracias a los "if not exists"
-- y "drop policy if exists".
-- =====================================================================

create extension if not exists "uuid-ossp";

-- ---------------------------------------------------------------------
-- 1. ENUM de roles y estados
-- ---------------------------------------------------------------------
do $$ begin
  create type rol_usuario as enum ('administrador', 'operario', 'cliente');
exception when duplicate_object then null; end $$;

do $$ begin
  create type estado_orden as enum ('abierta', 'en_proceso', 'empacada', 'enviada', 'cerrada');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- 2. USUARIOS ADMINISTRATIVOS (1 fila por cada auth.users, con su rol)
-- ---------------------------------------------------------------------
create table if not exists public.usuarios (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null,
  email text not null unique,
  rol rol_usuario not null default 'operario',
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 3. CLIENTES
-- ---------------------------------------------------------------------
create table if not exists public.clientes (
  id uuid primary key default uuid_generate_v4(),
  nombre text not null,
  documento text,
  telefono text,
  email text,
  direccion text,
  ciudad text,
  notas text,
  activo boolean not null default true,
  created_by uuid references public.usuarios(id),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 4. PRODUCTOS / INVENTARIO (con cantidades)
-- ---------------------------------------------------------------------
create table if not exists public.productos (
  id uuid primary key default uuid_generate_v4(),
  codigo text unique,
  nombre text not null,
  descripcion text,
  categoria text,
  unidad text default 'Unidad',
  cantidad numeric not null default 0,
  stock_minimo numeric not null default 0,
  precio numeric default 0,
  ubicacion text,
  activo boolean not null default true,
  created_by uuid references public.usuarios(id),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 5. FORMATOS (plantillas / documentos que administra el admin)
-- ---------------------------------------------------------------------
create table if not exists public.formatos (
  id uuid primary key default uuid_generate_v4(),
  nombre text not null,
  tipo text,
  descripcion text,
  contenido text,
  url_archivo text,
  activo boolean not null default true,
  created_by uuid references public.usuarios(id),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 6. ORDENES DE ENVÍO (trazabilidad abierta -> proceso -> empacada -> enviada)
-- ---------------------------------------------------------------------
create table if not exists public.ordenes (
  id uuid primary key default uuid_generate_v4(),
  numero_orden text unique not null,
  cliente_id uuid references public.clientes(id) not null,
  usuario_id uuid references public.usuarios(id),
  estado estado_orden not null default 'abierta',
  qr_code text,
  notas text,
  fecha_creacion timestamptz not null default now(),
  fecha_actualizacion timestamptz not null default now()
);

create table if not exists public.orden_items (
  id uuid primary key default uuid_generate_v4(),
  orden_id uuid references public.ordenes(id) on delete cascade not null,
  producto_id uuid references public.productos(id) not null,
  cantidad numeric not null default 1
);

create table if not exists public.orden_historial (
  id uuid primary key default uuid_generate_v4(),
  orden_id uuid references public.ordenes(id) on delete cascade not null,
  estado estado_orden not null,
  usuario_id uuid references public.usuarios(id),
  comentario text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 7. Triggers: numero_orden automático, fecha_actualizacion, historial
-- ---------------------------------------------------------------------
create or replace function public.generar_numero_orden()
returns trigger as $$
begin
  if new.numero_orden is null or new.numero_orden = '' then
    new.numero_orden := 'ORD-' || to_char(now(), 'YYYYMMDD') || '-' ||
      lpad((floor(random() * 9999))::text, 4, '0');
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_numero_orden on public.ordenes;
create trigger trg_numero_orden
  before insert on public.ordenes
  for each row execute function public.generar_numero_orden();

create or replace function public.actualizar_fecha_orden()
returns trigger as $$
begin
  new.fecha_actualizacion := now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_fecha_orden on public.ordenes;
create trigger trg_fecha_orden
  before update on public.ordenes
  for each row execute function public.actualizar_fecha_orden();

create or replace function public.registrar_historial_orden()
returns trigger as $$
begin
  if (tg_op = 'INSERT') or (old.estado is distinct from new.estado) then
    insert into public.orden_historial (orden_id, estado, usuario_id)
    values (new.id, new.estado, new.usuario_id);
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_historial_orden on public.ordenes;
create trigger trg_historial_orden
  after insert or update on public.ordenes
  for each row execute function public.registrar_historial_orden();

-- ---------------------------------------------------------------------
-- 8. Helper: rol del usuario autenticado actual
-- ---------------------------------------------------------------------
create or replace function public.rol_actual()
returns rol_usuario as $$
  select rol from public.usuarios where id = auth.uid();
$$ language sql stable security definer;

-- ---------------------------------------------------------------------
-- 9. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.usuarios enable row level security;
alter table public.clientes enable row level security;
alter table public.productos enable row level security;
alter table public.formatos enable row level security;
alter table public.ordenes enable row level security;
alter table public.orden_items enable row level security;
alter table public.orden_historial enable row level security;

drop policy if exists usuarios_select on public.usuarios;
create policy usuarios_select on public.usuarios for select
  using (auth.role() = 'authenticated');

drop policy if exists usuarios_insert on public.usuarios;
create policy usuarios_insert on public.usuarios for insert
  with check (public.rol_actual() = 'administrador');

drop policy if exists usuarios_update on public.usuarios;
create policy usuarios_update on public.usuarios for update
  using (public.rol_actual() = 'administrador' or id = auth.uid());

drop policy if exists usuarios_delete on public.usuarios;
create policy usuarios_delete on public.usuarios for delete
  using (public.rol_actual() = 'administrador');

drop policy if exists clientes_select on public.clientes;
create policy clientes_select on public.clientes for select
  using (auth.role() = 'authenticated');

drop policy if exists clientes_insert on public.clientes;
create policy clientes_insert on public.clientes for insert
  with check (public.rol_actual() = 'administrador');

drop policy if exists clientes_update on public.clientes;
create policy clientes_update on public.clientes for update
  using (public.rol_actual() = 'administrador');

drop policy if exists clientes_delete on public.clientes;
create policy clientes_delete on public.clientes for delete
  using (public.rol_actual() = 'administrador');

drop policy if exists productos_select on public.productos;
create policy productos_select on public.productos for select
  using (auth.role() = 'authenticated');

drop policy if exists productos_insert on public.productos;
create policy productos_insert on public.productos for insert
  with check (public.rol_actual() = 'administrador');

drop policy if exists productos_update on public.productos;
create policy productos_update on public.productos for update
  using (public.rol_actual() = 'administrador');

drop policy if exists productos_delete on public.productos;
create policy productos_delete on public.productos for delete
  using (public.rol_actual() = 'administrador');

drop policy if exists formatos_select on public.formatos;
create policy formatos_select on public.formatos for select
  using (auth.role() = 'authenticated');

drop policy if exists formatos_insert on public.formatos;
create policy formatos_insert on public.formatos for insert
  with check (public.rol_actual() = 'administrador');

drop policy if exists formatos_update on public.formatos;
create policy formatos_update on public.formatos for update
  using (public.rol_actual() = 'administrador');

drop policy if exists formatos_delete on public.formatos;
create policy formatos_delete on public.formatos for delete
  using (public.rol_actual() = 'administrador');

drop policy if exists ordenes_select on public.ordenes;
create policy ordenes_select on public.ordenes for select
  using (
    public.rol_actual() in ('administrador', 'operario')
    or cliente_id in (
      select id from public.clientes where email = (select email from public.usuarios where id = auth.uid())
    )
  );

drop policy if exists ordenes_insert on public.ordenes;
create policy ordenes_insert on public.ordenes for insert
  with check (public.rol_actual() in ('administrador', 'operario'));

drop policy if exists ordenes_update on public.ordenes;
create policy ordenes_update on public.ordenes for update
  using (public.rol_actual() in ('administrador', 'operario'));

drop policy if exists ordenes_delete on public.ordenes;
create policy ordenes_delete on public.ordenes for delete
  using (public.rol_actual() = 'administrador');

drop policy if exists orden_items_select on public.orden_items;
create policy orden_items_select on public.orden_items for select
  using (auth.role() = 'authenticated');

drop policy if exists orden_items_write on public.orden_items;
create policy orden_items_write on public.orden_items for insert
  with check (public.rol_actual() in ('administrador', 'operario'));

drop policy if exists orden_items_update on public.orden_items;
create policy orden_items_update on public.orden_items for update
  using (public.rol_actual() in ('administrador', 'operario'));

drop policy if exists orden_items_delete on public.orden_items;
create policy orden_items_delete on public.orden_items for delete
  using (public.rol_actual() in ('administrador', 'operario'));

drop policy if exists orden_historial_select on public.orden_historial;
create policy orden_historial_select on public.orden_historial for select
  using (auth.role() = 'authenticated');

drop policy if exists orden_historial_insert on public.orden_historial;
create policy orden_historial_insert on public.orden_historial for insert
  with check (auth.role() = 'authenticated');

-- ---------------------------------------------------------------------
-- 10. Primer usuario administrador
-- ---------------------------------------------------------------------
-- 1) Crea el usuario primero en Authentication > Users (o con signUp).
-- 2) Copia su UUID y pégalo aquí abajo, luego ejecuta este insert:
--
-- insert into public.usuarios (id, nombre, email, rol)
-- values ('PEGA-AQUI-EL-UUID', 'Nombre Administrador', 'admin@tudominio.com', 'administrador');

-- =====================================================================
-- FIN DEL ESQUEMA
-- =====================================================================
