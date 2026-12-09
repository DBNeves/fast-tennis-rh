import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './lib/auth'
import Layout from './components/Layout'
import Login from './pages/Login'
import TrocarSenha from './pages/TrocarSenha'
import { configurado } from './lib/supabase'
import MeusRecibos from './pages/colaborador/MeusRecibos'
import Painel from './pages/admin/Painel'
import Funcionarios from './pages/admin/Funcionarios'
import FuncionarioDetalhe from './pages/admin/FuncionarioDetalhe'
import Recibos from './pages/admin/Recibos'
import Escalas from './pages/admin/Escalas'
import HorasExtras from './pages/admin/HorasExtras'

export default function App() {
  const { session, perfil, carregando, precisaTrocarSenha, sair } = useAuth()

  if (!configurado) {
    return (
      <div className="centro">
        <div className="cartao">
          <h2>Falta configurar</h2>
          <p>Preencha SB_URL e SB_KEY no arquivo src/config.ts com os dados do projeto no Supabase.</p>
        </div>
      </div>
    )
  }
  if (carregando) return <div className="centro">Carregando…</div>
  if (!session) return <Login />
  if (precisaTrocarSenha) return <TrocarSenha />

  if (perfil === 'sem-acesso') {
    return (
      <div className="centro">
        <div className="cartao">
          <h2>Sem acesso</h2>
          <p>Este e-mail não está cadastrado no portal. Fale com a administração da unidade.</p>
          <button onClick={sair}>Sair</button>
        </div>
      </div>
    )
  }

  if (perfil === 'colaborador') {
    return (
      <Layout>
        <Routes>
          <Route path="/" element={<MeusRecibos />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    )
  }

  return (
    <Layout admin>
      <Routes>
        <Route path="/" element={<Painel />} />
        <Route path="/funcionarios" element={<Funcionarios />} />
        <Route path="/funcionarios/:id" element={<FuncionarioDetalhe />} />
        <Route path="/recibos" element={<Recibos />} />
        <Route path="/escalas" element={<Escalas />} />
        <Route path="/horas-extras" element={<HorasExtras />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}
