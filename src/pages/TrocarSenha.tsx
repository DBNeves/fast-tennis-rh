import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'

export default function TrocarSenha() {
  const { session, senhaTrocada, sair } = useAuth()
  const [senha, setSenha] = useState('')
  const [confirma, setConfirma] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function salvar(e: FormEvent) {
    e.preventDefault()
    if (senha.length < 8) return setErro('Use pelo menos 8 caracteres.')
    if (senha !== confirma) return setErro('As duas senhas não são iguais.')
    setOcupado(true)
    const { error } = await supabase.auth.updateUser({ password: senha, data: { senha_definida: true } })
    setOcupado(false)
    if (error) {
      return setErro(
        error.message.toLowerCase().includes('different') ? 'A senha nova precisa ser diferente da atual.' : error.message,
      )
    }
    senhaTrocada()
  }

  return (
    <div className="centro">
      <form className="cartao login" onSubmit={salvar}>
        <h2>Crie sua senha</h2>
        <p className="mudo">
          {session?.user.email}: escolha uma senha só sua para os próximos acessos.
        </p>
        <label>
          Senha nova
          <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoFocus autoComplete="new-password" />
        </label>
        <label>
          Repita a senha
          <input type="password" value={confirma} onChange={(e) => setConfirma(e.target.value)} autoComplete="new-password" />
        </label>
        {erro && <span className="alerta">{erro}</span>}
        <button disabled={ocupado}>Salvar senha</button>
        {session?.user.user_metadata?.senha_definida === true ? (
          <button type="button" className="link" onClick={senhaTrocada}>
            Cancelar
          </button>
        ) : (
          <button type="button" className="link" onClick={sair}>
            Sair
          </button>
        )}
      </form>
    </div>
  )
}
