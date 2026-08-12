import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import StatCard from '../components/StatCard'
import { ESTADO_LABEL } from '../utils/roles'

export default function Informes() {
  const [tab, setTab] = useState('ordenes') // ordenes | clientes | inventario
  const [ordenes, setOrdenes] = useState([])
  const [clientes, setClientes] = useState([])
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    async function cargar() {
      setCargando(true)
      const [{ data: o }, { data: c }, { data: p }] = await Promise.all([
        supabase.from('ordenes').select('*, clientes(nombre)').order('fecha_creacion', { ascending: false }),
        supabase.from('clientes').select('*').order('nombre'),
        supabase.from('productos').select('*').order('nombre'),
      ])
      setOrdenes(o || [])
      setClientes(c || [])
      setProductos(p || [])
      setCargando(false)
    }
    cargar()
  }, [])

  const resumenOrdenes = useMemo(() => {
    const porEstado = {}
    ordenes.forEach((o) => { porEstado[o.estado] = (porEstado[o.estado] || 0) + 1 })
    return porEstado
  }, [ordenes])

  const terminadas = ordenes.filter((o) => o.estado === 'enviada' || o.estado === 'cerrada')

  const valorInventario = productos.reduce((acc, p) => acc + Number(p.cantidad) * Number(p.precio || 0), 0)

  function exportarCSV(filas, columnas, nombreArchivo) {
    const encabezado = columnas.map((c) => c.label).join(',')
    const cuerpo = filas
      .map((f) => columnas.map((c) => `"${(f[c.key] ?? '').toString().replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([`${encabezado}\n${cuerpo}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = nombreArchivo
    a.click()
    URL.revokeObjectURL(url)
  }

  const tabs = [
    { id: 'ordenes', label: '📋 Órdenes terminadas' },
    { id: 'clientes', label: '👥 Clientes' },
    { id: 'inventario', label: '🗄️ Inventario' },
  ]

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">📊 Informes</h1>

      <div className="mb-6 flex gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 text-sm font-medium ${
              tab === t.id ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {cargando && <p className="text-slate-400">Cargando…</p>}

      {!cargando && tab === 'ordenes' && (
        <>
          <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
            {['abierta', 'en_proceso', 'empacada', 'enviada', 'cerrada'].map((e) => (
              <StatCard key={e} label={ESTADO_LABEL[e]} value={resumenOrdenes[e] || 0} />
            ))}
          </div>
          <button
            onClick={() => exportarCSV(
              terminadas,
              [
                { key: 'numero_orden', label: 'N Orden' },
                { key: 'estado', label: 'Estado' },
                { key: 'fecha_creacion', label: 'Fecha creación' },
                { key: 'fecha_actualizacion', label: 'Última actualización' },
              ],
              'informe_ordenes_terminadas.csv'
            )}
            className="mb-4 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-800"
          >
            ⬇️ Exportar CSV
          </button>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 dark:bg-slate-900/50 dark:text-slate-400">
                <tr><th className="px-4 py-3">N° Orden</th><th className="px-4 py-3">Cliente</th><th className="px-4 py-3">Estado</th><th className="px-4 py-3">Fecha</th></tr>
              </thead>
              <tbody>
                {terminadas.map((o) => (
                  <tr key={o.id} className="border-t border-slate-100 dark:border-slate-700">
                    <td className="px-4 py-3 font-mono text-xs">{o.numero_orden}</td>
                    <td className="px-4 py-3">{o.clientes?.nombre}</td>
                    <td className="px-4 py-3">{ESTADO_LABEL[o.estado]}</td>
                    <td className="px-4 py-3 text-slate-500">{new Date(o.fecha_creacion).toLocaleDateString('es-CO')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {!cargando && tab === 'clientes' && (
        <>
          <div className="mb-4 flex items-center justify-between">
            <StatCard label="Clientes registrados" value={clientes.length} icon="👥" />
            <button
              onClick={() => exportarCSV(
                clientes,
                [
                  { key: 'nombre', label: 'Nombre' }, { key: 'documento', label: 'Documento' },
                  { key: 'telefono', label: 'Teléfono' }, { key: 'email', label: 'Correo' }, { key: 'ciudad', label: 'Ciudad' },
                ],
                'informe_clientes.csv'
              )}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-800"
            >
              ⬇️ Exportar CSV
            </button>
          </div>
        </>
      )}

      {!cargando && tab === 'inventario' && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3">
            <StatCard label="Productos" value={productos.length} icon="🗄️" />
            <StatCard label="Stock bajo/agotado" value={productos.filter((p) => Number(p.cantidad) <= Number(p.stock_minimo)).length} accent="amber" />
            <StatCard label="Valor inventario" value={`$${valorInventario.toLocaleString('es-CO')}`} accent="emerald" />
          </div>
          <button
            onClick={() => exportarCSV(
              productos,
              [
                { key: 'codigo', label: 'Código' }, { key: 'nombre', label: 'Nombre' }, { key: 'categoria', label: 'Categoría' },
                { key: 'cantidad', label: 'Cantidad' }, { key: 'stock_minimo', label: 'Stock mínimo' }, { key: 'precio', label: 'Precio' },
              ],
              'informe_inventario.csv'
            )}
            className="mb-4 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-800"
          >
            ⬇️ Exportar CSV
          </button>
        </>
      )}
    </div>
  )
}
