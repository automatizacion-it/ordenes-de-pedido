import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import Modal from '../components/Modal'

const VACIO = { nombre: '', documento: '', telefono: '', email: '', direccion: '', ciudad: '', notas: '' }

export default function Clientes() {
  const { esAdmin } = useAuth()
  const [clientes, setClientes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [modalAbierto, setModalAbierto] = useState(false)
  const [editando, setEditando] = useState(null)
  const [form, setForm] = useState(VACIO)
  const [error, setError] = useState('')

  async function cargar() {
    setCargando(true)
    const { data, error } = await supabase
      .from('clientes')
      .select('*')
      .order('created_at', { ascending: false })
    if (!error) setClientes(data)
    setCargando(false)
  }

  useEffect(() => {
    cargar()
  }, [])

  function abrirNuevo() {
    setEditando(null)
    setForm(VACIO)
    setError('')
    setModalAbierto(true)
  }

  function abrirEditar(cliente) {
    setEditando(cliente)
    setForm(cliente)
    setError('')
    setModalAbierto(true)
  }

  async function guardar(e) {
    e.preventDefault()
    setError('')
    if (editando) {
      const { error } = await supabase.from('clientes').update(form).eq('id', editando.id)
      if (error) return setError(error.message)
    } else {
      const { error } = await supabase.from('clientes').insert(form)
      if (error) return setError(error.message)
    }
    setModalAbierto(false)
    cargar()
  }

  async function eliminar(id) {
    if (!confirm('¿Eliminar este cliente?')) return
    await supabase.from('clientes').delete().eq('id', id)
    cargar()
  }

  const filtrados = clientes.filter((c) =>
    `${c.nombre} ${c.documento} ${c.email}`.toLowerCase().includes(busqueda.toLowerCase())
  )

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">👥 Clientes</h1>
          <p className="text-sm text-slate-500">{clientes.length} registrados</p>
        </div>
        {esAdmin && (
          <button
            onClick={abrirNuevo}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            + Nuevo cliente
          </button>
        )}
      </div>

      <input
        type="text"
        placeholder="Buscar por nombre, documento o correo…"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        className="mb-4 w-full max-w-md rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-800"
      />

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 dark:bg-slate-900/50 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">Nombre</th>
              <th className="px-4 py-3">Documento</th>
              <th className="px-4 py-3">Teléfono</th>
              <th className="px-4 py-3">Correo</th>
              <th className="px-4 py-3">Ciudad</th>
              {esAdmin && <th className="px-4 py-3 text-right">Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {cargando && (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Cargando…</td></tr>
            )}
            {!cargando && filtrados.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Sin clientes todavía.</td></tr>
            )}
            {filtrados.map((c) => (
              <tr key={c.id} className="border-t border-slate-100 dark:border-slate-700">
                <td className="px-4 py-3 font-medium">{c.nombre}</td>
                <td className="px-4 py-3">{c.documento || '—'}</td>
                <td className="px-4 py-3">{c.telefono || '—'}</td>
                <td className="px-4 py-3">{c.email || '—'}</td>
                <td className="px-4 py-3">{c.ciudad || '—'}</td>
                {esAdmin && (
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => abrirEditar(c)} className="mr-3 text-brand-600 hover:underline">Editar</button>
                    <button onClick={() => eliminar(c.id)} className="text-rose-600 hover:underline">Eliminar</button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        abierto={modalAbierto}
        titulo={editando ? 'Editar cliente' : 'Nuevo cliente'}
        onClose={() => setModalAbierto(false)}
      >
        <form onSubmit={guardar} className="space-y-3">
          {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-900/30 dark:text-rose-300">{error}</div>}
          {[
            ['nombre', 'Nombre *', true],
            ['documento', 'Documento / NIT'],
            ['telefono', 'Teléfono'],
            ['email', 'Correo'],
            ['direccion', 'Dirección'],
            ['ciudad', 'Ciudad'],
          ].map(([campo, label, requerido]) => (
            <div key={campo}>
              <label className="mb-1 block text-sm font-medium">{label}</label>
              <input
                required={!!requerido}
                value={form[campo] || ''}
                onChange={(e) => setForm({ ...form, [campo]: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-900"
              />
            </div>
          ))}
          <div>
            <label className="mb-1 block text-sm font-medium">Notas</label>
            <textarea
              value={form.notas || ''}
              onChange={(e) => setForm({ ...form, notas: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-900"
              rows={2}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalAbierto(false)} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700">
              Cancelar
            </button>
            <button type="submit" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
              Guardar
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
