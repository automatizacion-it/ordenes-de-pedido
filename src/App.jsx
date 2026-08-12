import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Ordenes from './pages/Ordenes'
import OrdenDetalle from './pages/OrdenDetalle'
import Clientes from './pages/Clientes'
import Inventario from './pages/Inventario'
import Usuarios from './pages/Usuarios'
import Formatos from './pages/Formatos'
import Informes from './pages/Informes'
import { ROLES } from './utils/roles'

function Layout({ children }) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout>
              <Ordenes />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/ordenes/:id"
        element={
          <ProtectedRoute>
            <Layout>
              <OrdenDetalle />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/clientes"
        element={
          <ProtectedRoute>
            <Layout>
              <Clientes />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/inventario"
        element={
          <ProtectedRoute>
            <Layout>
              <Inventario />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/usuarios"
        element={
          <ProtectedRoute rolesPermitidos={[ROLES.ADMIN]}>
            <Layout>
              <Usuarios />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/formatos"
        element={
          <ProtectedRoute>
            <Layout>
              <Formatos />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/informes"
        element={
          <ProtectedRoute>
            <Layout>
              <Informes />
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}
