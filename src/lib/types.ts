export const TIPOS_CONTRATO = ['CLT', 'Temporário', 'Estágio', 'PJ', 'Autônomo'] as const
export const TIPOS_RECIBO = [
  'Mensal', 'Adiantamento', 'Férias', '13º - 1ª parcela', '13º - 2ª parcela', 'Rescisão', 'Outro',
] as const
export const TIPOS_DOCUMENTO = [
  'Contrato de trabalho', 'Documento pessoal', 'ASO / exame', 'Atestado', 'Férias',
  'Advertência', 'Rescisão', 'Outro',
] as const

export type Funcionario = {
  id: string
  nome: string
  email: string | null
  cargo: string | null
  tipo_contrato: string
  data_admissao: string | null
  data_desligamento: string | null
  ativo: boolean
  observacoes: string | null
}

export type Documento = {
  id: string
  funcionario_id: string
  tipo: string
  descricao: string | null
  arquivo_path: string
  enviado_em: string
}

export type Recibo = {
  id: string
  funcionario_id: string
  competencia: string
  tipo: string
  arquivo_path: string
  publicado_em: string
  visualizado_em: string | null
}

export type Escala = {
  id: string
  data: string
  turno: string
  funcionario_id: string
  observacao: string | null
}

export type HoraExtra = {
  id: string
  funcionario_id: string
  competencia: string
  data: string
  horas: number
  motivo: string | null
  enviado_contabilidade: boolean
}
