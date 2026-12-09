import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

function Marca() {
  return (
    <div className="marca">
      <span className="bola" aria-hidden />
      <div>
        <strong>Portal RH</strong>
        <small>Fast Tennis Santa Rosa</small>
      </div>
    </div>
  )
}

export default function Login() {
  const [modo, setModo] = useState<'entrar' | 'esqueci' | 'enviado'>('entrar')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function entrar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    setOcupado(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: senha })
    setOcupado(false)
    if (error) setErro(error.message.includes('Invalid login') ? 'E-mail ou senha incorretos.' : 'Não foi possível entrar. Tente de novo.')
  }

  async function esqueci(e: FormEvent) {
    e.preventDefault()
    setOcupado(true)
    // A resposta é a mesma para qualquer e-mail: não revelamos quem tem acesso.
    await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: window.location.origin + window.location.pathname,
    })
    setOcupado(false)
    setModo('enviado')
  }

  return (
    <div className="centro">
      {modo === 'entrar' && (
        <form className="cartao login" onSubmit={entrar}>
          <Marca />
          <label>
            E-mail
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoFocus autoComplete="username" />
          </label>
          <label>
            Senha
            <input type="password" required value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" />
          </label>
          {erro && <span className="alerta">{erro}</span>}
          <button disabled={ocupado}>{ocupado ? 'Entrando…' : 'Entrar'}</button>
          <button type="button" className="link" onClick={() => setModo('esqueci')}>
            Esqueci minha senha
          </button>
        </form>
      )}
      {modo === 'esqueci' && (
        <form className="cartao login" onSubmit={esqueci}>
          <Marca />
          <p>Digite seu e-mail. Se ele estiver cadastrado, você recebe um link para criar uma senha nova.</p>
          <label>
            E-mail
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
          </label>
          <button disabled={ocupado}>Enviar link</button>
          <button type="button" className="link" onClick={() => setModo('entrar')}>
            Voltar
          </button>
        </form>
      )}
      {modo === 'enviado' && (
        <div className="cartao login">
          <Marca />
          <p>Se <b>{email}</b> estiver cadastrado, o link chega em instantes. Confira também a caixa de spam.</p>
          <p className="mudo">Abra o link no mesmo navegador em que você pediu a senha nova.</p>
          <button type="button" className="secundario" onClick={() => setModo('entrar')}>
            Voltar ao login
          </button>
        </div>
      )}
    </div>
  )
}
