import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'

type Perfil = 'admin' | 'colaborador' | 'sem-acesso'
type Auth = { session: Session | null; perfil: Perfil | null; carregando: boolean; sair: () => void }

const Ctx = createContext<Auth>({ session: null, perfil: null, carregando: true, sair: () => {} })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (!data.session) setCarregando(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) {
      setPerfil(null)
      return
    }
    setCarregando(true)
    ;(async () => {
      const { data: admin } = await supabase.rpc('is_admin')
      if (admin) setPerfil('admin')
      else {
        const { data: id } = await supabase.rpc('meu_funcionario_id')
        setPerfil(id ? 'colaborador' : 'sem-acesso')
      }
      setCarregando(false)
    })()
  }, [session?.user.id])

  const sair = () => supabase.auth.signOut()
  return <Ctx.Provider value={{ session, perfil, carregando, sair }}>{children}</Ctx.Provider>
}

export const useAuth = () => useContext(Ctx)
