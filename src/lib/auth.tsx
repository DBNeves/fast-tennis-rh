import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'

type Perfil = 'admin' | 'colaborador' | 'sem-acesso'
type Auth = {
  session: Session | null
  perfil: Perfil | null
  carregando: boolean
  /** Primeiro acesso (senha criada no painel) ou link de "esqueci a senha". */
  precisaTrocarSenha: boolean
  senhaTrocada: () => void
  pedirTrocaSenha: () => void
  sair: () => void
}

const Ctx = createContext<Auth>({
  session: null, perfil: null, carregando: true, precisaTrocarSenha: false, senhaTrocada: () => {}, pedirTrocaSenha: () => {}, sair: () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [recuperacao, setRecuperacao] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (!data.session) setCarregando(false)
      // Limpa o ?code= que volta no link de redefinir senha.
      if (window.location.search) history.replaceState(null, '', window.location.pathname + window.location.hash)
    })
    const { data } = supabase.auth.onAuthStateChange((evento, s) => {
      if (evento === 'PASSWORD_RECOVERY') setRecuperacao(true)
      setSession(s)
    })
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

  const precisaTrocarSenha = !!session && (recuperacao || session.user.user_metadata?.senha_definida !== true)

  const senhaTrocada = () => {
    setRecuperacao(false)
    supabase.auth.refreshSession()
  }
  const sair = () => {
    setRecuperacao(false)
    supabase.auth.signOut()
  }

  return (
    <Ctx.Provider value={{ session, perfil, carregando, precisaTrocarSenha, senhaTrocada, pedirTrocaSenha: () => setRecuperacao(true), sair }}>
      {children}
    </Ctx.Provider>
  )
}

export const useAuth = () => useContext(Ctx)
