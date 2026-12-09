import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../../lib/supabase'
import { diaDaSemana, fmtCompetencia, fmtData, isoLocal, mesAtual } from '../../lib/format'
import { useFuncionarios } from '../../lib/useFuncionarios'
import type { Escala } from '../../lib/types'

const TURNOS = ['07h–12h', '12h–17h']

function proximoSabado() {
  const d = new Date()
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7))
  return isoLocal(d)
}

function fimDoMes(mes: string) {
  const [a, m] = mes.split('-').map(Number)
  return `${mes}-${String(new Date(a, m, 0).getDate()).padStart(2, '0')}`
}

export default function Escalas() {
  const { lista, nome } = useFuncionarios(true)
  const [mes, setMes] = useState(mesAtual())
  const [escalas, setEscalas] = useState<Escala[]>([])

  async function carregar() {
    const { data } = await supabase
      .from('escalas')
      .select('*')
      .gte('data', `${mes}-01`)
      .lte('data', fimDoMes(mes))
      .order('data')
      .order('turno')
    setEscalas(data ?? [])
  }

  useEffect(() => {
    carregar()
  }, [mes])

  async function adicionar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    const { error } = await supabase.from('escalas').insert({
      data: d.get('data'),
      turno: String(d.get('turno')).trim(),
      funcionario_id: d.get('funcionario_id'),
      observacao: String(d.get('observacao') || '') || null,
    })
    if (error) return alert(error.message.includes('unique') ? 'Essa pessoa já está nesse turno.' : error.message)
    carregar()
  }

  async function remover(id: string) {
    await supabase.from('escalas').delete().eq('id', id)
    carregar()
  }

  const porDia = escalas.reduce<Record<string, Escala[]>>((acc, e) => {
    ;(acc[e.data] ??= []).push(e)
    return acc
  }, {})

  return (
    <section>
      <div className="titulo-acao">
        <h1>Escalas</h1>
        <button className="secundario" onClick={() => window.print()}>
          Imprimir
        </button>
      </div>

      <form className="cartao linha nao-imprimir" onSubmit={adicionar}>
        <input name="data" type="date" defaultValue={proximoSabado()} required />
        <input name="turno" list="turnos" defaultValue={TURNOS[0]} required style={{ width: 110 }} />
        <datalist id="turnos">
          {TURNOS.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
        <select name="funcionario_id" required>
          <option value="">Funcionário…</option>
          {lista.map((f) => (
            <option key={f.id} value={f.id}>
              {f.nome}
            </option>
          ))}
        </select>
        <input name="observacao" placeholder="Observação" />
        <button>Adicionar</button>
      </form>

      <div className="linha nao-imprimir">
        <input type="month" value={mes} onChange={(e) => setMes(e.target.value)} />
      </div>

      <h2>{fmtCompetencia(`${mes}-01`)}</h2>
      {Object.keys(porDia).length === 0 ? (
        <div className="vazio">Nenhuma escala neste mês.</div>
      ) : (
        <table>
          <tbody>
            {Object.entries(porDia).map(([dia, itens]) =>
              itens.map((e, i) => (
                <tr key={e.id}>
                  {i === 0 && (
                    <td rowSpan={itens.length}>
                      <b>{diaDaSemana(dia)}</b> {fmtData(dia)}
                    </td>
                  )}
                  <td>{e.turno}</td>
                  <td>{nome(e.funcionario_id)}</td>
                  <td className="mudo">{e.observacao}</td>
                  <td className="direita nao-imprimir">
                    <button className="link perigo" onClick={() => remover(e.id)}>
                      remover
                    </button>
                  </td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      )}
    </section>
  )
}
