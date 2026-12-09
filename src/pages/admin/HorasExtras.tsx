import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../../lib/supabase'
import { fmtCompetencia, fmtData, mesAtual, mesParaCompetencia } from '../../lib/format'
import { useFuncionarios } from '../../lib/useFuncionarios'
import type { HoraExtra } from '../../lib/types'

const fmtHoras = (h: number) => h.toLocaleString('pt-BR', { maximumFractionDigits: 2 })

export default function HorasExtras() {
  const { lista, nome } = useFuncionarios()
  const [mes, setMes] = useState(mesAtual())
  const [itens, setItens] = useState<HoraExtra[]>([])
  const comp = mesParaCompetencia(mes)

  async function carregar() {
    const { data } = await supabase.from('horas_extras').select('*').eq('competencia', comp).order('data')
    setItens(data ?? [])
  }

  useEffect(() => {
    carregar()
  }, [comp])

  async function lancar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const d = new FormData(form)
    const { error } = await supabase.from('horas_extras').insert({
      funcionario_id: d.get('funcionario_id'),
      competencia: comp,
      data: d.get('data'),
      horas: Number(String(d.get('horas')).replace(',', '.')),
      motivo: String(d.get('motivo') || '') || null,
    })
    if (error) return alert(error.message)
    ;(form.elements.namedItem('horas') as HTMLInputElement).value = ''
    ;(form.elements.namedItem('motivo') as HTMLInputElement).value = ''
    carregar()
  }

  async function remover(id: string) {
    await supabase.from('horas_extras').delete().eq('id', id)
    carregar()
  }

  const resumo = Object.entries(
    itens.reduce<Record<string, number>>((acc, h) => {
      acc[h.funcionario_id] = (acc[h.funcionario_id] ?? 0) + Number(h.horas)
      return acc
    }, {}),
  )
    .map(([id, horas]) => ({ nome: nome(id), horas }))
    .sort((a, b) => a.nome.localeCompare(b.nome))

  const textoContabilidade =
    `Horas extras — ${fmtCompetencia(comp)} — Fast Tennis Santa Rosa\n\n` +
    resumo.map((r) => `${r.nome}: ${fmtHoras(r.horas)} h`).join('\n')

  function baixarCsv() {
    const linhas = [
      'funcionario;data;horas;motivo',
      ...itens.map((h) => [nome(h.funcionario_id), fmtData(h.data), fmtHoras(Number(h.horas)), h.motivo ?? ''].join(';')),
    ]
    const blob = new Blob(['﻿' + linhas.join('\n')], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `horas-extras-${mes}.csv`
    a.click()
  }

  async function marcarEnviado() {
    await supabase.from('horas_extras').update({ enviado_contabilidade: true }).eq('competencia', comp)
    carregar()
  }

  const todosEnviados = itens.length > 0 && itens.every((h) => h.enviado_contabilidade)

  return (
    <section>
      <h1>Horas extras</h1>
      <p className="mudo">Controle manual. No fim do mês, envie o resumo para a contabilidade lançar na folha.</p>

      <div className="linha">
        <input type="month" value={mes} onChange={(e) => setMes(e.target.value)} />
        {todosEnviados && <span className="ok">enviado à contabilidade</span>}
      </div>

      <form className="cartao linha" onSubmit={lancar}>
        <select name="funcionario_id" required>
          <option value="">Funcionário…</option>
          {lista
            .filter((f) => f.ativo)
            .map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome}
              </option>
            ))}
        </select>
        <input name="data" type="date" min={`${mes}-01`} required />
        <input name="horas" inputMode="decimal" placeholder="Horas (ex.: 1,5)" required style={{ width: 130 }} />
        <input name="motivo" placeholder="Motivo" />
        <button>Lançar</button>
      </form>

      <div className="duas-colunas">
        <div>
          <h2>Lançamentos de {fmtCompetencia(comp)}</h2>
          {itens.length === 0 ? (
            <div className="vazio">Nada lançado.</div>
          ) : (
            <table>
              <tbody>
                {itens.map((h) => (
                  <tr key={h.id}>
                    <td>{fmtData(h.data)}</td>
                    <td>{nome(h.funcionario_id)}</td>
                    <td>{fmtHoras(Number(h.horas))} h</td>
                    <td className="mudo">{h.motivo}</td>
                    <td className="direita">
                      <button className="link perigo" onClick={() => remover(h.id)}>
                        remover
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div>
          <h2>Resumo para a contabilidade</h2>
          <pre className="cartao">{textoContabilidade}</pre>
          <div className="linha">
            <button className="secundario" onClick={() => navigator.clipboard.writeText(textoContabilidade)}>
              Copiar texto
            </button>
            <button className="secundario" onClick={baixarCsv} disabled={!itens.length}>
              Baixar planilha (CSV)
            </button>
            <button onClick={marcarEnviado} disabled={!itens.length || todosEnviados}>
              Marcar como enviado
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
