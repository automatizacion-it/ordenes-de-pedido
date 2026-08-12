import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [perfil, setPerfil] = useState(null) // fila de public.usuarios
  const [cargando, setCargando] = useState(true)

  async function cargarPerfil(userId) {
    if (!userId) {
      setPerfil(null)
      return
    }
    const { data, error } = await supabase
      .from('usuarios')
      .select('*')
      .eq('id', userId)
      .single()
    if (!error) setPerfil(data)
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      cargarPerfil(session?.user?.id).finally(() => setCargando(false))
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      cargarPerfil(session?.user?.id)
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  async function iniciarSesion(email, password) {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error }
  }

  async function cerrarSesion() {
    await supabase.auth.signOut()
    setPerfil(null)
  }

  const rol = perfil?.rol ?? null
  const esAdmin = rol === 'administrador'
  const esOperario = rol === 'operario'
  const esCliente = rol === 'cliente'

  return (
    <AuthContext.Provider
      value={{
        session,
        perfil,
        rol,
        esAdmin,
        esOperario,
        esCliente,
        cargando,
        iniciarSesion,
        cerrarSesion,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}
