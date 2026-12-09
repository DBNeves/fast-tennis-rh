import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [enviando, setEnviando] = useState(false)

  async function entrar(e: FormEvent) {
    e.preventDefault()
    setEnviando(true)
    // Mesmo se o e-mail não for cadastrado, a mensagem é a mesma: não revelamos quem tem acesso.
    await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: window.location.origin },
    })
    setEnviando(false)
    setEnviado(true)
  }

  return (
    <div className="centro">
      <form className="cartao login" onSubmit={entrar}>
        <div className="marca">
          <span className="bola" aria-hidden />
          <div>
            <strong>Portal RH</strong>
            <small>Fast Tennis Santa Rosa</small>
          </div>
        </div>
        {enviado ? (
          <p>
            Se <b>{email}</b> estiver cadastrado, você vai receber um link de acesso em instantes. Confira também a
            caixa de spam.
          </p>
        ) : (
          <>
            <label>
              Seu e-mail
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
            </label>
            <button disabled={enviando}>{enviando ? 'Enviando…' : 'Receber link de acesso'}</button>
            <small className="mudo">Sem senha: você recebe um link por e-mail a cada acesso.</small>
          </>
        )}
      </form>
    </div>
  )
}
