import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useFuncionarios } from '../../lib/useFuncionarios'
import { fmtData } from '../../lib/format'
import { TIPOS_CONTRATO } from '../../lib/types'

export default function Funcionarios() {
  const { lista, carregando } = useFuncionarios()
  const [mostrarInativos, setMostrarInativos] = useState(false)
  const [novo, setNovo] = useState(false)
  const navigate = useNavigate()

  async function criar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const email = String(f.get('email') || '').trim().toLowerCase()
    const { data, error } = await supabase
      .from('funcionarios')
      .insert({
        nome: String(f.get('nome')).trim(),
        email: email || null,
        cargo: String(f.get('cargo') || '') || null,
        tipo_contrato: f.get('tipo_contrato'),
        data_admissao: f.get('data_admissao') || null,
      })
      .select()
      .single()
    if (error) return alert(error.message.includes('unique') ? 'Já existe funcionário com esse e-mail.' : error.message)
    navigate(`/funcionarios/${data.id}`)
  }

  const visiveis = lista.filter((f) => mostrarInativos || f.ativo)

  return (
    <section>
      <div className="titulo-acao">
        <h1>Funcionários</h1>
        <button onClick={() => setNovo(!novo)}>{novo ? 'Cancelar' : '+ Novo funcionário'}</button>
      </div>

      {novo && (
        <form className="cartao form-grade" onSubmit={criar}>
          <label>
            Nome completo
            <input name="nome" required />
          </label>
          <label>
            E-mail (para acessar os recibos)
            <input name="email" type="email" />
          </label>
          <label>
            Cargo
            <input name="cargo" placeholder="Professor, Vendedora…" />
          </label>
          <label>
            Contrato
            <select name="tipo_contrato">
              {TIPOS_CONTRATO.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Admissão
            <input name="data_admissao" type="date" />
          </label>
          <div className="acoes">
            <button>Salvar</button>
          </div>
        </form>
      )}

      <label className="check">
        <input type="checkbox" checked={mostrarInativos} onChange={(e) => setMostrarInativos(e.target.checked)} />
        Mostrar desligados
      </label>

      {carregando ? (
        <p>Carregando…</p>
      ) : visiveis.length === 0 ? (
        <div className="vazio">Nenhum funcionário cadastrado.</div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Cargo</th>
              <th>Contrato</th>
              <th>Admissão</th>
              <th>Acesso</th>
            </tr>
          </thead>
          <tbody>
            {visiveis.map((f) => (
              <tr key={f.id} className={f.ativo ? '' : 'inativo'}>
                <td>
                  <Link to={`/funcionarios/${f.id}`}>{f.nome}</Link>
                </td>
                <td>{f.cargo ?? '—'}</td>
                <td>{f.tipo_contrato}</td>
                <td>{fmtData(f.data_admissao)}</td>
                <td>{!f.ativo ? 'desligado' : f.email ? 'com e-mail' : <span className="alerta">sem e-mail</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
