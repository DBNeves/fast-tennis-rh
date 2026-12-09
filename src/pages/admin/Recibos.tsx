import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { abrirArquivo, apagarArquivo, enviarArquivo } from '../../lib/storage'
import { fmtCompetencia, fmtDataHora, mesAtual, mesParaCompetencia } from '../../lib/format'
import { useFuncionarios } from '../../lib/useFuncionarios'
import { TIPOS_RECIBO, type Recibo } from '../../lib/types'

/** Publicação do mês: uma linha por funcionário ativo, com o PDF de cada um. */
export default function Recibos() {
  const { lista } = useFuncionarios(true)
  const [mes, setMes] = useState(mesAtual())
  const [tipo, setTipo] = useState<string>('Mensal')
  const [recibos, setRecibos] = useState<Recibo[]>([])
  const [ocupado, setOcupado] = useState<string | null>(null)
  const comp = mesParaCompetencia(mes)

  async function carregar() {
    const { data } = await supabase.from('recibos').select('*').eq('competencia', comp).order('tipo')
    setRecibos(data ?? [])
  }

  useEffect(() => {
    carregar()
  }, [comp])

  async function publicar(funcionarioId: string, arquivo: File) {
    setOcupado(funcionarioId)
    try {
      const existente = recibos.find((r) => r.funcionario_id === funcionarioId && r.tipo === tipo)
      if (existente && !confirm('Já existe recibo desse tipo. Substituir?')) return
      const path = await enviarArquivo('recibos', funcionarioId, arquivo)
      if (existente) {
        const { error } = await supabase
          .from('recibos')
          .update({ arquivo_path: path, publicado_em: new Date().toISOString(), visualizado_em: null })
          .eq('id', existente.id)
        if (error) throw error
        await apagarArquivo('recibos', existente.arquivo_path)
      } else {
        const { error } = await supabase
          .from('recibos')
          .insert({ funcionario_id: funcionarioId, competencia: comp, tipo, arquivo_path: path })
        if (error) throw error
      }
      await carregar()
    } catch (err) {
      alert((err as Error).message)
    } finally {
      setOcupado(null)
    }
  }

  const doTipo = recibos.filter((r) => r.tipo === tipo)
  const pendentes = lista.filter((f) => !doTipo.some((r) => r.funcionario_id === f.id)).length

  return (
    <section>
      <h1>Recibos</h1>
      <div className="cartao linha">
        <label>
          Competência
          <input type="month" value={mes} onChange={(e) => setMes(e.target.value)} />
        </label>
        <label>
          Tipo
          <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
            {TIPOS_RECIBO.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <span className="mudo">
          {fmtCompetencia(comp)} · {doTipo.length} publicados · {pendentes} faltando
        </span>
      </div>

      <table>
        <thead>
          <tr>
            <th>Funcionário</th>
            <th>Situação</th>
            <th>Arquivo</th>
          </tr>
        </thead>
        <tbody>
          {lista.map((f) => {
            const r = doTipo.find((x) => x.funcionario_id === f.id)
            return (
              <tr key={f.id}>
                <td>
                  <Link to={`/funcionarios/${f.id}`}>{f.nome}</Link>
                  {!f.email && <div className="alerta">sem e-mail: não consegue acessar</div>}
                </td>
                <td>
                  {!r ? (
                    <span className="alerta">não publicado</span>
                  ) : r.visualizado_em ? (
                    <span className="ok">visto {fmtDataHora(r.visualizado_em)}</span>
                  ) : (
                    <span className="mudo">publicado, não aberto</span>
                  )}
                </td>
                <td>
                  {r && (
                    <button className="link" onClick={() => abrirArquivo('recibos', r.arquivo_path)}>
                      abrir
                    </button>
                  )}
                  <label className="botao-arquivo">
                    {ocupado === f.id ? 'Enviando…' : r ? 'substituir' : 'enviar PDF'}
                    <input
                      type="file"
                      accept="application/pdf,image/*"
                      disabled={ocupado !== null}
                      onChange={(e) => {
                        const a = e.target.files?.[0]
                        e.target.value = ''
                        if (a) publicar(f.id, a)
                      }}
                    />
                  </label>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}
