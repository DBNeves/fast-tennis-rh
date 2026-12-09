import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { fmtCompetencia, mesAtual, mesParaCompetencia, fmtData, diaDaSemana, isoLocal } from '../../lib/format'
import { useFuncionarios } from '../../lib/useFuncionarios'
import type { Escala } from '../../lib/types'

export default function Painel() {
  const { lista, nome } = useFuncionarios()
  const [recibosMes, setRecibosMes] = useState(0)
  const [naoVistos, setNaoVistos] = useState(0)
  const [heMes, setHeMes] = useState(0)
  const [proximas, setProximas] = useState<Escala[]>([])
  const comp = mesParaCompetencia(mesAtual())

  useEffect(() => {
    ;(async () => {
      const r = await supabase.from('recibos').select('id', { count: 'exact', head: true }).eq('competencia', comp)
      setRecibosMes(r.count ?? 0)
      const nv = await supabase.from('recibos').select('id', { count: 'exact', head: true }).is('visualizado_em', null)
      setNaoVistos(nv.count ?? 0)
      const he = await supabase.from('horas_extras').select('horas').eq('competencia', comp)
      setHeMes((he.data ?? []).reduce((s, x) => s + Number(x.horas), 0))
      const hoje = isoLocal()
      const es = await supabase.from('escalas').select('*').gte('data', hoje).order('data').order('turno').limit(8)
      setProximas(es.data ?? [])
    })()
  }, [comp])

  const ativos = lista.filter((f) => f.ativo).length

  return (
    <section>
      <h1>Painel</h1>
      <div className="kpis">
        <Link to="/funcionarios" className="kpi">
          <b>{ativos}</b>
          <span>funcionários ativos</span>
        </Link>
        <Link to="/recibos" className="kpi">
          <b>{recibosMes}</b>
          <span>recibos de {fmtCompetencia(comp)}</span>
        </Link>
        <Link to="/recibos" className="kpi">
          <b>{naoVistos}</b>
          <span>recibos ainda não abertos</span>
        </Link>
        <Link to="/horas-extras" className="kpi">
          <b>{heMes.toLocaleString('pt-BR')} h</b>
          <span>horas extras em {fmtCompetencia(comp)}</span>
        </Link>
      </div>

      <h2>Próximas escalas</h2>
      {proximas.length === 0 ? (
        <div className="vazio">Nenhuma escala futura cadastrada.</div>
      ) : (
        <table>
          <tbody>
            {proximas.map((e) => (
              <tr key={e.id}>
                <td>
                  {diaDaSemana(e.data)} {fmtData(e.data)}
                </td>
                <td>{e.turno}</td>
                <td>{nome(e.funcionario_id)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
