import { NavLink, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

const linkBase =
  'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors'
const linkActive = 'bg-brand-600 text-white'
const linkIdle =
  'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'

export default function Navbar() {
  const { perfil, esAdmin, cerrarSesion } = useAuth()
  const navigate = useNavigate()
  const [dark, setDark] = useState(document.documentElement.classList.contains('dark'))
  const [menuAbierto, setMenuAbierto] = useState(false)

  function toggleDark() {
    document.documentElement.classList.toggle('dark')
    setDark(!dark)
  }

  async function salir() {
    await cerrarSesion()
    navigate('/login')
  }

  // Nav visible para todos los autenticados. Los ítems maestros
  // (clientes, inventario, usuarios, formatos) solo los CREA el admin,
  // pero la navegación/lectura queda disponible para el equipo.
  const items = [
    { to: '/', label: 'Órdenes', icon: '📋' },
    { to: '/clientes', label: 'Clientes', icon: '👥' },
    { to: '/inventario', label: 'Inventario', icon: '🗄️' },
    { to: '/usuarios', label: 'Usuarios', icon: '👤', soloAdmin: true },
    { to: '/formatos', label: 'Formatos', icon: '📄' },
    { to: '/informes', label: 'Informes', icon: '📊' },
  ]

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">📦</span>
          <span className="font-semibold tracking-tight">Automatización IT</span>
        </div>

        <nav className="hidden items-center gap-1 md:flex">
          {items
            .filter((i) => !i.soloAdmin || esAdmin)
            .map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `${linkBase} ${isActive ? linkActive : linkIdle}`
                }
              >
                <span aria-hidden="true">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleDark}
            aria-label="Cambiar tema claro/oscuro"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {dark ? '☀️' : '🌙'}
          </button>

          <div className="hidden text-right text-sm md:block">
            <div className="font-medium">{perfil?.nombre}</div>
            <div className="text-xs capitalize text-slate-500">{perfil?.rol}</div>
          </div>

          <button
            onClick={salir}
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            🚪 Salir
          </button>

          <button
            className="rounded-lg p-2 md:hidden"
            onClick={() => setMenuAbierto(!menuAbierto)}
            aria-label="Abrir menú"
          >
            ☰
          </button>
        </div>
      </div>

      {menuAbierto && (
        <nav className="flex flex-col gap-1 border-t border-slate-200 p-3 md:hidden dark:border-slate-800">
          {items
            .filter((i) => !i.soloAdmin || esAdmin)
            .map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMenuAbierto(false)}
                className={({ isActive }) =>
                  `${linkBase} ${isActive ? linkActive : linkIdle}`
                }
              >
                <span aria-hidden="true">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
        </nav>
      )}
    </header>
  )
}
