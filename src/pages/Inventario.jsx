import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import Modal from '../components/Modal'
import StatCard from '../components/StatCard'

const VACIO = {
  codigo: '', nombre: '', descripcion: '', categoria: '', unidad: 'Unidad',
  cantidad: 0, stock_minimo: 0, precio: 0, ubicacion: '',
}

export default function Inventario() {
  const { esAdmin } = useAuth()
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [filtro, setFiltro] = useState('todos') // todos | ok | bajo | agotado
  const [busqueda, setBusqueda] = useState('')
  const [modalAbierto, setModalAbierto] = useState(false)
  const [editando, setEditando] = useState(null)
  const [form, setForm] = useState(VACIO)
  const [error, setError] = useState('')

  async function cargar() {
    setCargando(true)
    const { data, error } = await supabase
      .from('productos')
      .select('*')
      .order('created_at', { ascending: false })
    if (!error) setProductos(data)
    setCargando(false)
  }

  useEffect(() => {
    cargar()
  }, [])

  function estadoStock(p) {
    if (Number(p.cantidad) <= 0) return 'agotado'
    if (Number(p.cantidad) <= Number(p.stock_minimo)) return 'bajo'
    return 'ok'
  }

  const stats = useMemo(() => {
    const total = productos.length
    const activos = productos.filter((p) => p.activo).length
    const bajo = productos.filter((p) => estadoStock(p) === 'bajo').length
    const agotados = productos.filter((p) => estadoStock(p) === 'agotado').length
    return { total, activos, bajo, agotados }
  }, [productos])

  const filtrados = productos.filter((p) => {
    const pasaFiltro = filtro === 'todos' || estadoStock(p) === filtro
    const pasaBusqueda = `${p.nombre} ${p.codigo} ${p.categoria}`.toLowerCase().includes(busqueda.toLowerCase())
    return pasaFiltro && pasaBusqueda
  })

  function abrirNuevo() {
    setEditando(null)
    setForm(VACIO)
    setError('')
    setModalAbierto(true)
  }

  function abrirEditar(p) {
    setEditando(p)
    setForm(p)
    setError('')
    setModalAbierto(true)
  }

  async function guardar(e) {
    e.preventDefault()
    setError('')
    const payload = { ...form, cantidad: Number(form.cantidad), stock_minimo: Number(form.stock_minimo), precio: Number(form.precio) }
    if (editando) {
      const { error } = await supabase.from('productos').update(payload).eq('id', editando.id)
      if (error) return setError(error.message)
    } else {
      const { error } = await supabase.from('productos').insert(payload)
      if (error) return setError(error.message)
    }
    setModalAbierto(false)
    cargar()
  }

  async function eliminar(id) {
    if (!confirm('¿Eliminar este producto del inventario?')) return
    await supabase.from('productos').delete().eq('id', id)
    cargar()
  }

  const badge = {
    ok: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
    bajo: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
    agotado: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
  }
  const badgeLabel = { ok: 'Stock OK', bajo: 'Stock bajo', agotado: 'Agotado' }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">🗄️ Inventario</h1>
          <p className="text-sm text-slate-500">Insumos, materiales y equipos por categoría</p>
        </div>
        {esAdmin && (
          <button onClick={abrirNuevo} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
            + Nuevo producto
          </button>
        )}
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total" value={stats.total} icon="📦" />
        <StatCard label="Activos" value={stats.activos} icon="✅" accent="emerald" />
        <StatCard label="Stock bajo" value={stats.bajo} icon="⚠️" accent="amber" />
        <StatCard label="Agotados" value={stats.agotados} icon="🚫" accent="rose" />
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Buscar por nombre, código o categoría…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          className="w-full max-w-md rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-800"
        />
        <select
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-800"
        >
          <option value="todos">Todos los stocks</option>
          <option value="ok">Stock OK</option>
          <option value="bajo">Stock bajo</option>
          <option value="agotado">Agotados</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 dark:bg-slate-900/50 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">Código</th>
              <th className="px-4 py-3">Nombre</th>
              <th className="px-4 py-3">Categoría</th>
              <th className="px-4 py-3">Cantidad</th>
              <th className="px-4 py-3">Estado</th>
              {esAdmin && <th className="px-4 py-3 text-right">Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {cargando && <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Cargando…</td></tr>}
            {!cargando && filtrados.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Sin productos.</td></tr>
            )}
            {filtrados.map((p) => (
              <tr key={p.id} className="border-t border-slate-100 dark:border-slate-700">
                <td className="px-4 py-3">{p.codigo || '—'}</td>
                <td className="px-4 py-3 font-medium">{p.nombre}</td>
                <td className="px-4 py-3">{p.categoria || '—'}</td>
                <td className="px-4 py-3">{p.cantidad} {p.unidad}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-1 text-xs font-medium ${badge[estadoStock(p)]}`}>
                    {badgeLabel[estadoStock(p)]}
                  </span>
                </td>
                {esAdmin && (
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => abrirEditar(p)} className="mr-3 text-brand-600 hover:underline">Editar</button>
                    <button onClick={() => eliminar(p.id)} className="text-rose-600 hover:underline">Eliminar</button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal abierto={modalAbierto} titulo={editando ? 'Editar producto' : 'Nuevo producto'} onClose={() => setModalAbierto(false)}>
        <form onSubmit={guardar} className="space-y-3">
          {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-900/30 dark:text-rose-300">{error}</div>}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium">Código</label>
              <input value={form.codigo || ''} onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-900" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Categoría</label>
              <input value={form.categoria || ''} onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-900" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Nombre *</label>
            <input required value={form.nombre || ''} onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-900" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Descripción</label>
            <textarea value={form.descripcion || ''} onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-900" rows={2} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium">Unidad</label>
              <select value={form.unidad || 'Unidad'} onChange={(e) => setForm({ ...form, unidad: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-900">
                {['Unidad', 'Metro', 'Rollo', 'Caja', 'Kit', 'Par', 'Juego'].map((u) => <option key={u}>{u}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Cantidad</label>
              <input type="number" step="any" value={form.cantidad} onChange={(e) => setForm({ ...form, cantidad: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-900" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Stock mínimo</label>
              <input type="number" step="any" value={form.stock_minimo} onChange={(e) => setForm({ ...form, stock_minimo: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-900" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium">Precio ($)</label>
              <input type="number" step="any" value={form.precio} onChange={(e) => setForm({ ...form, precio: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-900" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Ubicación</label>
              <input value={form.ubicacion || ''} onChange={(e) => setForm({ ...form, ubicacion: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-900" />
            </div>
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
