import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { abrirArquivo, apagarArquivo, enviarArquivo } from '../../lib/storage'
import { fmtCompetencia, fmtDataHora, mesAtual, mesParaCompetencia } from '../../lib/format'
import { TIPOS_CONTRATO, TIPOS_DOCUMENTO, TIPOS_RECIBO, type Documento, type Funcionario, type Recibo } from '../../lib/types'

export default function FuncionarioDetalhe() {
  const { id } = useParams<{ id: string }>()
  const [f, setF] = useState<Funcionario | null>(null)
  const [docs, setDocs] = useState<Documento[]>([])
  const [recibos, setRecibos] = useState<Recibo[]>([])
  const [salvo, setSalvo] = useState(false)
  const [enviando, setEnviando] = useState(false)

  async function carregar() {
    const [a, b, c] = await Promise.all([
      supabase.from('funcionarios').select('*').eq('id', id!).single(),
      supabase.from('documentos').select('*').eq('funcionario_id', id!).order('enviado_em', { ascending: false }),
      supabase.from('recibos').select('*').eq('funcionario_id', id!).order('competencia', { ascending: false }),
    ])
    setF(a.data)
    setDocs(b.data ?? [])
    setRecibos(c.data ?? [])
  }

  useEffect(() => {
    carregar()
  }, [id])

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    const val = (k: string) => String(d.get(k) ?? '').trim() || null
    const { error } = await supabase
      .from('funcionarios')
      .update({
        nome: val('nome'),
        email: val('email')?.toLowerCase() ?? null,
        cargo: val('cargo'),
        tipo_contrato: val('tipo_contrato'),
        data_admissao: val('data_admissao'),
        data_desligamento: val('data_desligamento'),
        ativo: d.get('ativo') === 'on',
        observacoes: val('observacoes'),
      })
      .eq('id', id!)
    if (error) return alert(error.message)
    setSalvo(true)
    setTimeout(() => setSalvo(false), 2000)
    carregar()
  }

  async function enviarDoc(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const d = new FormData(form)
    const arquivo = d.get('arquivo') as File
    if (!arquivo?.size) return
    setEnviando(true)
    try {
      const path = await enviarArquivo('documentos', id!, arquivo)
      const { error } = await supabase.from('documentos').insert({
        funcionario_id: id,
        tipo: d.get('tipo'),
        descricao: String(d.get('descricao') || '') || arquivo.name,
        arquivo_path: path,
      })
      if (error) throw error
      form.reset()
      carregar()
    } catch (err) {
      alert((err as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  async function enviarRecibo(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const d = new FormData(form)
    const arquivo = d.get('arquivo') as File
    if (!arquivo?.size) return
    setEnviando(true)
    try {
      const path = await enviarArquivo('recibos', id!, arquivo)
      const { error } = await supabase.from('recibos').insert({
        funcionario_id: id,
        competencia: mesParaCompetencia(String(d.get('mes'))),
        tipo: d.get('tipo'),
        arquivo_path: path,
      })
      if (error) {
        await apagarArquivo('recibos', path)
        throw new Error(error.message.includes('unique') ? 'Já existe recibo desse tipo nessa competência.' : error.message)
      }
      form.reset()
      carregar()
    } catch (err) {
      alert((err as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  async function apagarDoc(doc: Documento) {
    if (!confirm(`Apagar "${doc.descricao}"?`)) return
    await apagarArquivo('documentos', doc.arquivo_path)
    await supabase.from('documentos').delete().eq('id', doc.id)
    carregar()
  }

  async function apagarRecibo(r: Recibo) {
    if (!confirm(`Apagar o recibo ${r.tipo} de ${fmtCompetencia(r.competencia)}?`)) return
    await apagarArquivo('recibos', r.arquivo_path)
    await supabase.from('recibos').delete().eq('id', r.id)
    carregar()
  }

  if (!f) return <p>Carregando…</p>

  return (
    <section>
      <Link to="/funcionarios" className="mudo">
        ← Funcionários
      </Link>
      <h1>{f.nome}</h1>

      <form key={f.id + String(f.ativo)} className="cartao form-grade" onSubmit={salvar}>
        <label>
          Nome completo
          <input name="nome" defaultValue={f.nome} required />
        </label>
        <label>
          E-mail de acesso
          <input name="email" type="email" defaultValue={f.email ?? ''} />
        </label>
        <label>
          Cargo
          <input name="cargo" defaultValue={f.cargo ?? ''} />
        </label>
        <label>
          Contrato
          <select name="tipo_contrato" defaultValue={f.tipo_contrato}>
            {TIPOS_CONTRATO.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Admissão
          <input name="data_admissao" type="date" defaultValue={f.data_admissao ?? ''} />
        </label>
        <label>
          Desligamento
          <input name="data_desligamento" type="date" defaultValue={f.data_desligamento ?? ''} />
        </label>
        <label className="largo">
          Observações
          <textarea name="observacoes" rows={3} defaultValue={f.observacoes ?? ''} />
        </label>
        <label className="check">
          <input name="ativo" type="checkbox" defaultChecked={f.ativo} />
          Ativo (desmarque ao desligar: o acesso ao portal é bloqueado)
        </label>
        <div className="acoes">
          <button>Salvar alterações</button>
          {salvo && <span className="ok">Salvo</span>}
        </div>
      </form>

      <div className="duas-colunas">
        <div>
          <h2>Recibos de pagamento</h2>
          <form className="cartao linha" onSubmit={enviarRecibo}>
            <input name="mes" type="month" defaultValue={mesAtual()} required />
            <select name="tipo">
              {TIPOS_RECIBO.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <input name="arquivo" type="file" accept="application/pdf,image/*" required />
            <button disabled={enviando}>Publicar</button>
          </form>
          {recibos.length === 0 ? (
            <div className="vazio">Nenhum recibo.</div>
          ) : (
            <table>
              <tbody>
                {recibos.map((r) => (
                  <tr key={r.id}>
                    <td>{fmtCompetencia(r.competencia)}</td>
                    <td>{r.tipo}</td>
                    <td className="mudo">{r.visualizado_em ? `visto ${fmtDataHora(r.visualizado_em)}` : 'não aberto'}</td>
                    <td className="direita">
                      <button className="link" onClick={() => abrirArquivo('recibos', r.arquivo_path)}>
                        abrir
                      </button>
                      <button className="link perigo" onClick={() => apagarRecibo(r)}>
                        apagar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div>
          <h2>Documentos</h2>
          <form className="cartao linha" onSubmit={enviarDoc}>
            <select name="tipo">
              {TIPOS_DOCUMENTO.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <input name="descricao" placeholder="Descrição (opcional)" />
            <input name="arquivo" type="file" required />
            <button disabled={enviando}>Enviar</button>
          </form>
          {docs.length === 0 ? (
            <div className="vazio">Nenhum documento. O colaborador não vê esta lista.</div>
          ) : (
            <table>
              <tbody>
                {docs.map((d) => (
                  <tr key={d.id}>
                    <td>{d.tipo}</td>
                    <td>{d.descricao}</td>
                    <td className="mudo">{fmtDataHora(d.enviado_em)}</td>
                    <td className="direita">
                      <button className="link" onClick={() => abrirArquivo('documentos', d.arquivo_path)}>
                        abrir
                      </button>
                      <button className="link perigo" onClick={() => apagarDoc(d)}>
                        apagar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  )
}
