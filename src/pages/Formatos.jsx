import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import Modal from '../components/Modal'

const VACIO = { nombre: '', tipo: 'Documento', descripcion: '', contenido: '', url_archivo: '' }

export default function Formatos() {
  const { esAdmin } = useAuth()
  const [formatos, setFormatos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [modalAbierto, setModalAbierto] = useState(false)
  const [editando, setEditando] = useState(null)
  const [form, setForm] = useState(VACIO)
  const [error, setError] = useState('')

  async function cargar() {
    setCargando(true)
    const { data, error } = await supabase.from('formatos').select('*').order('created_at', { ascending: false })
    if (!error) setFormatos(data)
    setCargando(false)
  }

  useEffect(() => { cargar() }, [])

  function abrirNuevo() { setEditando(null); setForm(VACIO); setError(''); setModalAbierto(true) }
  function abrirEditar(f) { setEditando(f); setForm(f); setError(''); setModalAbierto(true) }

  async function guardar(e) {
    e.preventDefault()
    setError('')
    if (editando) {
      const { error } = await supabase.from('formatos').update(form).eq('id', editando.id)
      if (error) return setError(error.message)
    } else {
      const { error } = await supabase.from('formatos').insert(form)
      if (error) return setError(error.message)
    }
    setModalAbierto(false)
    cargar()
  }

  async function eliminar(id) {
    if (!confirm('¿Eliminar este formato?')) return
    await supabase.from('formatos').delete().eq('id', id)
    cargar()
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">📄 Formatos</h1>
          <p className="text-sm text-slate-500">Plantillas y documentos del proceso</p>
        </div>
        {esAdmin && (
          <button onClick={abrirNuevo} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
            + Nuevo formato
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cargando && <p className="text-slate-400">Cargando…</p>}
        {!cargando && formatos.length === 0 && <p className="text-slate-400">Sin formatos todavía.</p>}
        {formatos.map((f) => (
          <div key={f.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-800">
            <div className="mb-1 text-xs font-medium uppercase text-brand-600 dark:text-brand-300">{f.tipo}</div>
            <h3 className="font-semibold">{f.nombre}</h3>
            {f.descripcion && <p className="mt-1 text-sm text-slate-500">{f.descripcion}</p>}
            {f.url_archivo && (
              <a href={f.url_archivo} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-brand-600 hover:underline">
                Ver archivo →
              </a>
            )}
            {esAdmin && (
              <div className="mt-3 flex gap-3 text-sm">
                <button onClick={() => abrirEditar(f)} className="text-brand-600 hover:underline">Editar</button>
                <button onClick={() => eliminar(f.id)} className="text-rose-600 hover:underline">Eliminar</button>
              </div>
            )}
          </div>
        ))}
      </div>

      <Modal abierto={modalAbierto} titulo={editando ? 'Editar formato' : 'Nuevo formato'} onClose={() => setModalAbierto(false)}>
        <form onSubmit={guardar} className="space-y-3">
          {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-900/30 dark:text-rose-300">{error}</div>}
          <div>
            <label className="mb-1 block text-sm font-medium">Nombre *</label>
            <input required value={form.nombre || ''} onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-900" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Tipo</label>
            <input value={form.tipo || ''} onChange={(e) => setForm({ ...form, tipo: e.target.value })}
              placeholder="Ej: Remisión, Acta, Cotización"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-900" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Descripción</label>
            <textarea value={form.descripcion || ''} onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-900" rows={2} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">URL del archivo (Supabase Storage u otro)</label>
            <input value={form.url_archivo || ''} onChange={(e) => setForm({ ...form, url_archivo: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-900" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalAbierto(false)} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700">Cancelar</button>
            <button type="submit" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">Guardar</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
