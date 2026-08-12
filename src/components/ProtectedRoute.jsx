import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Envuelve rutas que requieren sesión iniciada. Si se pasa "rolesPermitidos"
// y el rol del usuario no está en la lista, lo manda al inicio.
export default function ProtectedRoute({ children, rolesPermitidos }) {
  const { session, rol, cargando } = useAuth()

  if (cargando) {
    return (
      <div className="flex h-screen items-center justify-center text-slate-400">
        Cargando…
      </div>
    )
  }

  if (!session) return <Navigate to="/login" replace />

  if (rolesPermitidos && !rolesPermitidos.includes(rol)) {
    return <Navigate to="/" replace />
  }

  return children
}
