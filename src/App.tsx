import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './lib/auth'
import Layout from './components/Layout'
import Login from './pages/Login'
import MeusRecibos from './pages/colaborador/MeusRecibos'
import Painel from './pages/admin/Painel'
import Funcionarios from './pages/admin/Funcionarios'
import FuncionarioDetalhe from './pages/admin/FuncionarioDetalhe'
import Recibos from './pages/admin/Recibos'
import Escalas from './pages/admin/Escalas'
import HorasExtras from './pages/admin/HorasExtras'

export default function App() {
  const { session, perfil, carregando, sair } = useAuth()

  if (carregando) return <div className="centro">Carregando…</div>
  if (!session) return <Login />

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
