import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import type { Funcionario } from './types'

export function useFuncionarios(apenasAtivos = false) {
  const [lista, setLista] = useState<Funcionario[]>([])
  const [carregando, setCarregando] = useState(true)

  async function recarregar() {
    let q = supabase.from('funcionarios').select('*').order('nome')
    if (apenasAtivos) q = q.eq('ativo', true)
    const { data } = await q
    setLista(data ?? [])
    setCarregando(false)
  }

  useEffect(() => {
    recarregar()
  }, [apenasAtivos])

  const nome = (id: string) => lista.find((f) => f.id === id)?.nome ?? '—'
  return { lista, carregando, recarregar, nome }
}
