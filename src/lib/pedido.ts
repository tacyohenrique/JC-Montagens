import { AGENDAMENTO } from './constants'

/** Serviços que o cliente pode pedir pelo site. `acao` só existe nos que dependem do móvel. */
export const SERVICOS = [
  { id: 'montagem', nome: 'Montagem de Móveis', icone: '🪑', acao: 'montar' },
  { id: 'desmontagem', nome: 'Desmontagem de Móveis', icone: '📦', acao: 'desmontar' },
  { id: 'montagem_desmontagem', nome: 'Montagem + Desmontagem', icone: '🔄', acao: 'desmontar e montar' },
  { id: 'conserto', nome: 'Conserto de Móveis', icone: '🔧', acao: null },
  { id: 'regulagem', nome: 'Regulagem de Móveis', icone: '⚙️', acao: null },
  { id: 'instalacao', nome: 'Instalação de Cortinas', icone: '🪟', acao: null },
] as const

export type ServicoId = (typeof SERVICOS)[number]['id']

export interface MovelDoPedido {
  id: number
  nome: string
  categoria: string
  tempoMontagemMin: number
  tempoDesmontageemMin: number | null
  precoMontagemDe: string
  precoDesmontageemDe: string | null
}

export const servicoPorId = (id: string) => SERVICOS.find((s) => s.id === id)

/** Montar e desmontar dependem do móvel; os outros serviços, da descrição. */
export const dependeDoMovel = (id: string) => Boolean(servicoPorId(id)?.acao)

type Tempos = Pick<MovelDoPedido, 'tempoMontagemMin' | 'tempoDesmontageemMin'>

/**
 * Tempo reservado na agenda, em minutos.
 * Sem tempo de desmontagem cadastrado, vale o de montagem. Sem o móvel na lista, vale o tempo padrão.
 */
export function duracaoDoServico(tipo: string, movel?: Tempos | null, tempoDoServico?: number | null): number {
  if (!dependeDoMovel(tipo)) return tempoDoServico || AGENDAMENTO.duracaoPadraoServicoMin
  const montagem = movel?.tempoMontagemMin ?? AGENDAMENTO.duracaoPadraoMovelMin
  const desmontagem = movel?.tempoDesmontageemMin ?? montagem
  if (tipo === 'montagem') return montagem
  if (tipo === 'desmontagem') return desmontagem
  return montagem + desmontagem
}

/** Menor preço para o pedido, ou null quando a empresa ainda precisa informar. */
export function precoInicial(
  tipo: string, movel?: Pick<MovelDoPedido, 'precoMontagemDe' | 'precoDesmontageemDe'> | null
): number | null {
  if (!movel || !dependeDoMovel(tipo)) return null
  const montagem = Number(movel.precoMontagemDe)
  const desmontagem = movel.precoDesmontageemDe === null ? null : Number(movel.precoDesmontageemDe)
  if (tipo === 'montagem') return montagem
  if (tipo === 'desmontagem') return desmontagem
  return desmontagem === null ? null : montagem + desmontagem
}

/** 90 vira "1h30". */
export function textoDaDuracao(minutos: number): string {
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  if (!horas) return `${resto} min`
  return resto ? `${horas}h${String(resto).padStart(2, '0')}` : `${horas}h`
}

export const CIDADES: Record<string, string> = {
  jaboatao: 'Jaboatão dos Guararapes',
  recife: 'Recife',
  cabo: 'Cabo de Santo Agostinho',
}
