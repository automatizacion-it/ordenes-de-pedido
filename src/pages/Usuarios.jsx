import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import Modal from '../components/Modal'

// Nota: esta pantalla administra la tabla public.usuarios (perfil + rol).
// Crear la cuenta de acceso (auth.users) se hace desde Supabase Auth o con
// supabase.auth.admin (requiere Service Role, normalmente vía una función
// Edge — ver README/CLAUDE.md). Aquí el admin vincula el UUID ya creado
// con su nombre y rol.
const VACIO = { id: '', nombre: '', email: '', rol: 'operario', activo: true }

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [modalAbierto, setModalAbierto] = useState(false)
  const [editando, setEditando] = useState(null)
  const [form, setForm] = useState(VACIO)
  const [error, setError] = useState('')

  async function cargar() {
    setCargando(true)
    const { data, error } = await supabase.from('usuarios').select('*').order('created_at', { ascending: false })
    if (!error) setUsuarios(data)
    setCargando(false)
  }

  useEffect(() => { cargar() }, [])

  function abrirNuevo() {
    setEditando(null)
    setForm(VACIO)
    setError('')
    setModalAbierto(true)
  }

  function abrirEditar(u) {
    setEditando(u)
    setForm(u)
    setError('')
    setModalAbierto(true)
  }

  async function guardar(e) {
    e.preventDefault()
    setError('')
    if (editando) {
      const { error } = await supabase.from('usuarios').update({
        nombre: form.nombre, rol: form.rol, activo: form.activo,
      }).eq('id', editando.id)
      if (error) return setError(error.message)
    } else {
      if (!form.id) return setError('Debes indicar el UUID del usuario (creado antes en Supabase Auth).')
      const { error } = await supabase.from('usuarios').insert({
        id: form.id, nombre: form.nombre, email: form.email, rol: form.rol, activo: form.activo,
      })
      if (error) return setError(error.message)
    }
    setModalAbierto(false)
    cargar()
  }

  async function eliminar(id) {
    if (!confirm('¿Eliminar este usuario administrativo?')) return
    await supabase.from('usuarios').delete().eq('id', id)
    cargar()
  }

  const rolBadge = {
    administrador: 'bg-brand-100 text-brand-800 dark:bg-brand-900/40 dark:text-brand-300',
    operario: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
    cliente: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">👤 Usuarios</h1>
          <p className="text-sm text-slate-500">Administrador, operario y cliente</p>
        </div>
        <button onClick={abrirNuevo} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
          + Vincular usuario
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 dark:bg-slate-900/50 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">Nombre</th>
              <th className="px-4 py-3">Correo</th>
              <th className="px-4 py-3">Rol</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {cargando && <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">Cargando…</td></tr>}
            {!cargando && usuarios.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">Sin usuarios.</td></tr>
            )}
            {usuarios.map((u) => (
              <tr key={u.id} className="border-t border-slate-100 dark:border-slate-700">
                <td className="px-4 py-3 font-medium">{u.nombre}</td>
                <td className="px-4 py-3">{u.email}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-1 text-xs font-medium capitalize ${rolBadge[u.rol]}`}>{u.rol}</span>
                </td>
                <td className="px-4 py-3">{u.activo ? 'Activo' : 'Inactivo'}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => abrirEditar(u)} className="mr-3 text-brand-600 hover:underline">Editar</button>
                  <button onClick={() => eliminar(u.id)} className="text-rose-600 hover:underline">Eliminar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal abierto={modalAbierto} titulo={editando ? 'Editar usuario' : 'Vincular usuario'} onClose={() => setModalAbierto(false)}>
        <form onSubmit={guardar} className="space-y-3">
          {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-900/30 dark:text-rose-300">{error}</div>}
          {!editando && (
            <div>
              <label className="mb-1 block text-sm font-medium">UUID (Supabase Auth) *</label>
              <input required value={form.id} onChange={(e) => setForm({ ...form, id: e.target.value })}
                placeholder="Copiado desde Authentication > Users"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs dark:border-slate-600 dark:bg-slate-900" />
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium">Nombre *</label>
            <input required value={form.nombre || ''} onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-900" />
          </div>
          {!editando && (
            <div>
              <label className="mb-1 block text-sm font-medium">Correo *</label>
              <input required type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-900" />
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium">Rol *</label>
            <select value={form.rol} onChange={(e) => setForm({ ...form, rol: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-900">
              <option value="administrador">Administrador</option>
              <option value="operario">Operario</option>
              <option value="cliente">Cliente</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={!!form.activo} onChange={(e) => setForm({ ...form, activo: e.target.checked })} />
            Usuario activo
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalAbierto(false)} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700">Cancelar</button>
            <button type="submit" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">Guardar</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
