const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

/** "2026-11-01" -> "nov/2026" */
export function fmtCompetencia(iso: string) {
  const [a, m] = iso.split('-')
  return `${MESES[Number(m) - 1]}/${a}`
}

/** "2026-11-15" -> "15/11/2026" (sem fuso horário) */
export function fmtData(iso: string | null) {
  if (!iso) return '—'
  const [a, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${a}`
}

export function fmtDataHora(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

/** "2026-11" (input type=month) -> "2026-11-01" */
export const mesParaCompetencia = (mes: string) => `${mes}-01`

export function mesAtual() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function diaDaSemana(iso: string) {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(a, m - 1, d).toLocaleDateString('pt-BR', { weekday: 'short' })
}

/** Nome de arquivo seguro para o Storage */
export function nomeSeguro(nome: string) {
  return nome.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '_')
}

/** Data local (não UTC) no formato ISO "2026-11-15" */
export function isoLocal(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
