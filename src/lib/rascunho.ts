import { dependeDoMovel, type MovelDoPedido, type ServicoId } from './pedido'
import { dadosClienteSchema } from './validations/agendamento-form'

/** O que a pessoa já preencheu no agendamento. */
export interface Rascunho {
  tipoServico: ServicoId | ''
  movel: MovelDoPedido | null
  descricao: string
  dataServico: string
  horaInicio: string
  cliente: Record<
    'clienteNome' | 'clienteTelefone' | 'clienteEmail' | 'clienteCidade' | 'clienteEndereco' |
    'clienteComplemento' | 'clienteObservacoes', string
  >
}

export const RASCUNHO_VAZIO: Rascunho = {
  tipoServico: '', movel: null, descricao: '', dataServico: '', horaInicio: '',
  cliente: {
    clienteNome: '', clienteTelefone: '', clienteEmail: '', clienteCidade: '',
    clienteEndereco: '', clienteComplemento: '', clienteObservacoes: '',
  },
}

export const DESCRICAO_MINIMA = 10

// Cada mudança limpa só o que deixou de valer: o horário depende da duração, que depende do serviço e do móvel.
export function escolherServico(r: Rascunho, tipoServico: ServicoId): Rascunho {
  return tipoServico === r.tipoServico ? r : { ...r, tipoServico, movel: null, descricao: '', horaInicio: '' }
}

export function escolherMovel(r: Rascunho, movel: MovelDoPedido): Rascunho {
  return { ...r, movel, descricao: '', horaInicio: movel.id === r.movel?.id ? r.horaInicio : '' }
}

export function descrever(r: Rascunho, descricao: string): Rascunho {
  return { ...r, descricao, movel: null, horaInicio: r.movel ? '' : r.horaInicio }
}

export function escolherData(r: Rascunho, dataServico: string): Rascunho {
  return { ...r, dataServico, horaInicio: dataServico === r.dataServico ? r.horaInicio : '' }
}

/** Primeira etapa que ainda falta; 6 é a conferência. Assim, corrigir um campo não refaz o resto. */
export function etapaQueFalta(r: Rascunho): number {
  if (!r.tipoServico) return 1
  const temMovel = dependeDoMovel(r.tipoServico) && r.movel
  if (!temMovel && r.descricao.trim().length < DESCRICAO_MINIMA) return 2
  if (!r.dataServico) return 3
  if (!r.horaInicio) return 4
  return dadosClienteSchema.safeParse(r.cliente).success ? 6 : 5
}

/** Corpo do pedido enviado para a API. */
export function paraEnviar(r: Rascunho) {
  const { clienteObservacoes, ...cliente } = r.cliente
  return {
    ...cliente,
    tipoServico: r.tipoServico,
    movelId: r.movel?.id,
    descricaoCustomizada: r.descricao.trim() || undefined,
    dataServico: r.dataServico,
    horaInicio: r.horaInicio,
    observacoes: clienteObservacoes || undefined,
  }
}

const CHAVE = 'jc-agendamento'

/** Fica só nesta aba e some quando ela fecha. */
export function guardarRascunho(rascunho: Rascunho, etapa: number) {
  try {
    sessionStorage.setItem(CHAVE, JSON.stringify({ rascunho, etapa }))
  } catch {
    // Navegador sem espaço ou com o armazenamento bloqueado: o formulário segue funcionando
  }
}

export function apagarRascunho() {
  try {
    sessionStorage.removeItem(CHAVE)
  } catch {}
}

export function lerRascunho(): { rascunho: Rascunho; etapa: number } {
  try {
    const salvo = JSON.parse(sessionStorage.getItem(CHAVE) ?? 'null')
    if (salvo) {
      const rascunho: Rascunho = {
        ...RASCUNHO_VAZIO, ...salvo.rascunho,
        cliente: { ...RASCUNHO_VAZIO.cliente, ...salvo.rascunho.cliente },
      }
      return { rascunho, etapa: Math.min(Number(salvo.etapa) || 1, etapaQueFalta(rascunho)) }
    }
  } catch {}
  return { rascunho: RASCUNHO_VAZIO, etapa: 1 }
}
