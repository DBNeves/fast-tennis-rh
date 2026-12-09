import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { abrirArquivo } from '../../lib/storage'
import { fmtCompetencia, fmtDataHora } from '../../lib/format'
import type { Recibo } from '../../lib/types'

export default function MeusRecibos() {
  const [recibos, setRecibos] = useState<Recibo[] | null>(null)
  const [nome, setNome] = useState('')

  useEffect(() => {
    ;(async () => {
      const { data: f } = await supabase.from('funcionarios').select('nome').maybeSingle()
      setNome(f?.nome ?? '')
      const { data } = await supabase
        .from('recibos')
        .select('*')
        .order('competencia', { ascending: false })
        .order('tipo')
      setRecibos(data ?? [])
    })()
  }, [])

  async function abrir(r: Recibo) {
    await abrirArquivo('recibos', r.arquivo_path)
    if (!r.visualizado_em) {
      await supabase.rpc('marcar_recibo_visualizado', { recibo_id: r.id })
      setRecibos((rs) => rs?.map((x) => (x.id === r.id ? { ...x, visualizado_em: new Date().toISOString() } : x)) ?? null)
    }
  }

  return (
    <section>
      <h1>Olá{nome ? `, ${nome.split(' ')[0]}` : ''}</h1>
      <p className="mudo">Seus recibos de pagamento. Clique para abrir ou baixar o PDF.</p>
      {recibos === null ? (
        <p>Carregando…</p>
      ) : recibos.length === 0 ? (
        <div className="vazio">Nenhum recibo publicado ainda.</div>
      ) : (
        <div className="grade-recibos">
          {recibos.map((r) => (
            <button key={r.id} className="recibo" onClick={() => abrir(r)}>
              <span className="comp">{fmtCompetencia(r.competencia)}</span>
              <span>{r.tipo}</span>
              {!r.visualizado_em && <span className="selo">novo</span>}
              <small className="mudo">publicado em {fmtDataHora(r.publicado_em)}</small>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
