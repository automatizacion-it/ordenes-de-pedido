// Utilidades de permisos por rol.
// Solo el administrador puede crear/editar/eliminar clientes, inventario,
// usuarios y formatos. Operario y admin gestionan órdenes. Cliente solo lee.
export const ROLES = {
  ADMIN: 'administrador',
  OPERARIO: 'operario',
  CLIENTE: 'cliente',
}

export function puedeGestionarMaestros(rol) {
  return rol === ROLES.ADMIN
}

export function puedeGestionarOrdenes(rol) {
  return rol === ROLES.ADMIN || rol === ROLES.OPERARIO
}

export const ESTADOS_ORDEN = ['abierta', 'en_proceso', 'empacada', 'enviada', 'cerrada']

export const ESTADO_LABEL = {
  abierta: 'Abierta',
  en_proceso: 'En proceso',
  empacada: 'Empacada',
  enviada: 'Enviada',
  cerrada: 'Cerrada',
}

export const ESTADO_COLOR = {
  abierta: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  en_proceso: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  empacada: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300',
  enviada: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  cerrada: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
}
