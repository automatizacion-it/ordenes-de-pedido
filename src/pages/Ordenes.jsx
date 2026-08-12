import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import Modal from '../components/Modal'
import StatCard from '../components/StatCard'
import { ESTADO_LABEL, ESTADO_COLOR, puedeGestionarOrdenes } from '../utils/roles'

export default function Ordenes() {
  const { rol, perfil } = useAuth()
  const navigate = useNavigate()
  const [ordenes, setOrdenes] = useState([])
  const [clientes, setClientes] = useState([])
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [filtroEstado, setFiltroEstado] = useState('todas')
  const [modalAbierto, setModalAbierto] = useState(false)
  const [error, setError] = useState('')

  const [clienteId, setClienteId] = useState('')
  const [items, setItems] = useState([{ producto_id: '', cantidad: 1 }])
  const [notas, setNotas] = useState('')

  async function cargarTodo() {
    setCargando(true)
    const [{ data: o }, { data: c }, { data: p }] = await Promise.all([
      supabase.from('ordenes').select('*, clientes(nombre)').order('fecha_creacion', { ascending: false }),
      supabase.from('clientes').select('id, nombre').eq('activo', true).order('nombre'),
      supabase.from('productos').select('id, nombre, cantidad').eq('activo', true).order('nombre'),
    ])
    setOrdenes(o || [])
    setClientes(c || [])
    setProductos(p || [])
    setCargando(false)
  }

  useEffect(() => { cargarTodo() }, [])

  const stats = useMemo(() => {
    const abiertas = ordenes.filter((o) => o.estado === 'abierta' || o.estado === 'en_proceso').length
    const empacadas = ordenes.filter((o) => o.estado === 'empacada').length
    const enviadas = ordenes.filter((o) => o.estado === 'enviada').length
    const cerradas = ordenes.filter((o) => o.estado === 'cerrada').length
    return { total: ordenes.length, abiertas, empacadas, enviadas, cerradas }
  }, [ordenes])

  const filtradas = filtroEstado === 'todas' ? ordenes : ordenes.filter((o) => o.estado === filtroEstado)

  function abrirNueva() {
    setClienteId('')
    setItems([{ producto_id: '', cantidad: 1 }])
    setNotas('')
    setError('')
    setModalAbierto(true)
  }

  function actualizarItem(i, campo, valor) {
    const copia = [...items]
    copia[i] = { ...copia[i], [campo]: valor }
    setItems(copia)
  }

  function agregarItem() { setItems([...items, { producto_id: '', cantidad: 1 }]) }
  function quitarItem(i) { setItems(items.filter((_, idx) => idx !== i)) }

  async function crearOrden(e) {
    e.preventDefault()
    setError('')
    if (!clienteId) return setError('Selecciona un cliente.')
    const itemsValidos = items.filter((it) => it.producto_id)
    if (itemsValidos.length === 0) return setError('Agrega al menos un producto.')

    const { data: orden, error: errOrden } = await supabase
      .from('ordenes')
      .insert({ cliente_id: clienteId, usuario_id: perfil?.id, notas, estado: 'abierta' })
      .select()
      .single()
    if (errOrden) return setError(errOrden.message)

    // El QR guarda el número de orden para poderlo leer desde el celular
    await supabase.from('ordenes').update({ qr_code: orden.numero_orden }).eq('id', orden.id)

    const filas = itemsValidos.map((it) => ({
      orden_id: orden.id, producto_id: it.producto_id, cantidad: Number(it.cantidad) || 1,
    }))
    const { error: errItems } = await supabase.from('orden_items').insert(filas)
    if (errItems) return setError(errItems.message)

    setModalAbierto(false)
    cargarTodo()
    navigate(`/ordenes/${orden.id}`)
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">📋 Órdenes de envío</h1>
          <p className="text-sm text-slate-500">Trazabilidad: abierta → en proceso → empacada → enviada</p>
        </div>
        {puedeGestionarOrdenes(rol) && (
          <button onClick={abrirNueva} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
            + Generar orden
          </button>
        )}
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatCard label="Total" value={stats.total} icon="📦" />
        <StatCard label="Abiertas" value={stats.abiertas} icon="🟡" accent="amber" />
        <StatCard label="Empacadas" value={stats.empacadas} icon="📦" />
        <StatCard label="Enviadas" value={stats.enviadas} icon="🚚" accent="emerald" />
        <StatCard label="Cerradas" value={stats.cerradas} icon="✅" />
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {['todas', 'abierta', 'en_proceso', 'empacada', 'enviada', 'cerrada'].map((f) => (
          <button
            key={f}
            onClick={() => setFiltroEstado(f)}
            className={`rounded-full px-3 py-1 text-sm font-medium ${
              filtroEstado === f
                ? 'bg-brand-600 text-white'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {f === 'todas' ? 'Todas' : ESTADO_LABEL[f]}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 dark:bg-slate-900/50 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">N° Orden</th>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3">Creada</th>
              <th className="px-4 py-3 text-right">Ver</th>
            </tr>
          </thead>
          <tbody>
            {cargando && <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">Cargando…</td></tr>}
            {!cargando && filtradas.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">No hay órdenes con este filtro.</td></tr>
            )}
            {filtradas.map((o) => (
              <tr key={o.id} className="border-t border-slate-100 dark:border-slate-700">
                <td className="px-4 py-3 font-mono text-xs">{o.numero_orden}</td>
                <td className="px-4 py-3 font-medium">{o.clientes?.nombre || '—'}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-1 text-xs font-medium ${ESTADO_COLOR[o.estado]}`}>
                    {ESTADO_LABEL[o.estado]}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-500">{new Date(o.fecha_creacion).toLocaleDateString('es-CO')}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => navigate(`/ordenes/${o.id}`)} className="text-brand-600 hover:underline">Detalle →</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal abierto={modalAbierto} titulo="Generar orden de envío" onClose={() => setModalAbierto(false)}>
        <form onSubmit={crearOrden} className="space-y-3">
          {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-900/30 dark:text-rose-300">{error}</div>}
          <div>
            <label className="mb-1 block text-sm font-medium">Cliente *</label>
            <select required value={clienteId} onChange={(e) => setClienteId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-900">
              <option value="">Selecciona un cliente…</option>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Productos *</label>
            <div className="space-y-2">
              {items.map((it, i) => (
                <div key={i} className="flex gap-2">
                  <select value={it.producto_id} onChange={(e) => actualizarItem(i, 'producto_id', e.target.value)}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900">
                    <option value="">Producto…</option>
                    {productos.map((p) => <option key={p.id} value={p.id}>{p.nombre} (disp: {p.cantidad})</option>)}
                  </select>
                  <input type="number" min="1" value={it.cantidad} onChange={(e) => actualizarItem(i, 'cantidad', e.target.value)}
                    className="w-20 rounded-lg border border-slate-300 px-2 py-2 text-sm dark:border-slate-600 dark:bg-slate-900" />
                  {items.length > 1 && (
                    <button type="button" onClick={() => quitarItem(i)} className="px-2 text-rose-500">✕</button>
                  )}
                </div>
              ))}
            </div>
            <button type="button" onClick={agregarItem} className="mt-2 text-sm text-brand-600 hover:underline">+ Agregar producto</button>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Notas</label>
            <textarea value={notas} onChange={(e) => setNotas(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-slate-600 dark:bg-slate-900" rows={2} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalAbierto(false)} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700">Cancelar</button>
            <button type="submit" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">Generar orden</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
