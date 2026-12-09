import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../lib/auth'

const MENU_ADMIN = [
  { to: '/', label: 'Painel', end: true },
  { to: '/funcionarios', label: 'Funcionários' },
  { to: '/recibos', label: 'Recibos' },
  { to: '/escalas', label: 'Escalas' },
  { to: '/horas-extras', label: 'Horas extras' },
]

export default function Layout({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { session, sair, pedirTrocaSenha } = useAuth()
  return (
    <div className="app">
      <header className="topo">
        <div className="marca">
          <span className="bola" aria-hidden />
          <div>
            <strong>Portal RH</strong>
            <small>Fast Tennis Santa Rosa</small>
          </div>
        </div>
        {admin && (
          <nav>
            {MENU_ADMIN.map((m) => (
              <NavLink key={m.to} to={m.to} end={m.end}>
                {m.label}
              </NavLink>
            ))}
          </nav>
        )}
        <div className="usuario">
          <span>{session?.user.email}</span>
          <button className="link" onClick={pedirTrocaSenha}>
            Trocar senha
          </button>
          <button className="secundario" onClick={sair}>
            Sair
          </button>
        </div>
      </header>
      <main>{children}</main>
    </div>
  )
}
