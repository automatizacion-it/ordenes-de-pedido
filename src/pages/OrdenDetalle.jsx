import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import QRScanner from '../components/QRScanner'
import { ESTADOS_ORDEN, ESTADO_LABEL, ESTADO_COLOR, puedeGestionarOrdenes } from '../utils/roles'

export default function OrdenDetalle() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { rol, perfil } = useAuth()
  const [orden, setOrden] = useState(null)
  const [items, setItems] = useState([])
  const [historial, setHistorial] = useState([])
  const [cargando, setCargando] = useState(true)
  const [escanerAbierto, setEscanerAbierto] = useState(false)
  const [mensajeEscaner, setMensajeEscaner] = useState('')

  async function cargar() {
    setCargando(true)
    const { data: o } = await supabase.from('ordenes').select('*, clientes(*)').eq('id', id).single()
    const { data: it } = await supabase.from('orden_items').select('*, productos(nombre, codigo, unidad)').eq('orden_id', id)
    const { data: hist } = await supabase.from('orden_historial').select('*, usuarios(nombre)').eq('orden_id', id).order('created_at')
    setOrden(o)
    setItems(it || [])
    setHistorial(hist || [])
    setCargando(false)
  }

  useEffect(() => { cargar() }, [id])

  async function cambiarEstado(nuevoEstado) {
    const { error } = await supabase
      .from('ordenes')
      .update({ estado: nuevoEstado, usuario_id: perfil?.id })
      .eq('id', id)
    if (!error) cargar()
  }

  function manejarEscaneo(texto) {
    setEscanerAbierto(false)
    if (orden?.numero_orden && texto.trim() === orden.numero_orden) {
      setMensajeEscaner('✅ QR verificado: coincide con esta orden. Puedes avanzar el estado.')
    } else {
      setMensajeEscaner(`⚠️ El código leído (${texto}) no coincide con esta orden. Búscala en el listado.`)
    }
  }

  if (cargando) return <p className="text-slate-400">Cargando…</p>
  if (!orden) return <p className="text-slate-400">No se encontró la orden.</p>

  const idxEstado = ESTADOS_ORDEN.indexOf(orden.estado)
  const siguienteEstado = ESTADOS_ORDEN[idxEstado + 1]

  return (
    <div>
      <Link to="/" className="mb-4 inline-block text-sm text-brand-600 hover:underline">← Volver a órdenes</Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-mono text-2xl font-bold">{orden.numero_orden}</h1>
          <span className={`mt-2 inline-block rounded-full px-3 py-1 text-sm font-medium ${ESTADO_COLOR[orden.estado]}`}>
            {ESTADO_LABEL[orden.estado]}
          </span>
        </div>

        {puedeGestionarOrdenes(rol) && siguienteEstado && (
          <button
            onClick={() => cambiarEstado(siguienteEstado)}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            Avanzar a: {ESTADO_LABEL[siguienteEstado]} →
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Datos del cliente y productos */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-800">
            <h2 className="mb-3 font-semibold">👤 Datos del cliente</h2>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-slate-500">Nombre</dt><dd className="font-medium">{orden.clientes?.nombre}</dd></div>
              <div><dt className="text-slate-500">Documento</dt><dd>{orden.clientes?.documento || '—'}</dd></div>
              <div><dt className="text-slate-500">Teléfono</dt><dd>{orden.clientes?.telefono || '—'}</dd></div>
              <div><dt className="text-slate-500">Dirección</dt><dd>{orden.clientes?.direccion || '—'}</dd></div>
            </dl>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-800">
            <h2 className="mb-3 font-semibold">📦 Productos</h2>
            <table className="w-full text-left text-sm">
              <thead className="text-slate-500">
                <tr><th className="py-1">Producto</th><th className="py-1">Código</th><th className="py-1">Cantidad</th></tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.id} className="border-t border-slate-100 dark:border-slate-700">
                    <td className="py-2 font-medium">{it.productos?.nombre}</td>
                    <td className="py-2">{it.productos?.codigo || '—'}</td>
                    <td className="py-2">{it.cantidad} {it.productos?.unidad}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-800">
            <h2 className="mb-3 font-semibold">🕓 Trazabilidad</h2>
            <ol className="space-y-3 border-l-2 border-slate-200 pl-4 dark:border-slate-700">
              {historial.map((h) => (
                <li key={h.id} className="relative">
                  <span className="absolute -left-[21px] top-1 h-3 w-3 rounded-full bg-brand-600" />
                  <div className="text-sm font-medium">{ESTADO_LABEL[h.estado]}</div>
                  <div className="text-xs text-slate-500">
                    {new Date(h.created_at).toLocaleString('es-CO')} · {h.usuarios?.nombre || 'Sistema'}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* QR + usuario + escáner */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center dark:border-slate-800 dark:bg-slate-800">
            <h2 className="mb-3 font-semibold">📱 Código QR de la orden</h2>
            <div className="flex justify-center rounded-xl bg-white p-4">
              <QRCodeSVG value={orden.numero_orden} size={180} includeMargin />
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Escanéalo con el celular para verificar la orden en bodega o entrega.
            </p>
            <button
              onClick={() => { setMensajeEscaner(''); setEscanerAbierto(!escanerAbierto) }}
              className="mt-3 w-full rounded-lg border border-brand-600 px-4 py-2 text-sm font-medium text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-900/20"
            >
              {escanerAbierto ? 'Cerrar cámara' : '📷 Escanear QR'}
            </button>
            {escanerAbierto && (
              <div className="mt-3">
                <QRScanner onResultado={manejarEscaneo} onError={(m) => setMensajeEscaner(`⚠️ ${m}`)} />
              </div>
            )}
            {mensajeEscaner && <p className="mt-3 text-sm">{mensajeEscaner}</p>}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-800">
            <h2 className="mb-2 font-semibold">👷 Responsable</h2>
            <p className="text-sm text-slate-500">Última actualización por:</p>
            <p className="font-medium">{historial[historial.length - 1]?.usuarios?.nombre || '—'}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
