import { describe, expect, it } from 'vitest'
import { dadosClienteSchema } from '@/lib/validations/agendamento-form'
import {
  RASCUNHO_VAZIO, descrever, escolherData, escolherMovel, escolherServico, etapaQueFalta, paraEnviar,
  type Rascunho,
} from '@/lib/rascunho'

const cliente = {
  clienteNome: 'Cliente Fictício',
  clienteTelefone: '(81) 99999-9999',
  clienteEmail: '',
  clienteCidade: 'recife',
  clienteEndereco: 'Rua de Teste, 100',
  clienteComplemento: '',
  clienteObservacoes: '',
}
const movel = {
  id: 7, nome: 'Guarda-roupa', categoria: 'quarto', tempoMontagemMin: 120, tempoDesmontageemMin: 60,
  precoMontagemDe: '120.00', precoDesmontageemDe: '70.00',
}
const completo: Rascunho = {
  tipoServico: 'montagem', movel, descricao: '', dataServico: '2030-01-10', horaInicio: '09:30', cliente,
}

describe('dados do cliente', () => {
  it('aceita e-mail vazio', () => {
    expect(dadosClienteSchema.safeParse(cliente).success).toBe(true)
  })

  it.each([
    ['clienteTelefone', '8199'],
    ['clienteEndereco', 'Rua'],
    ['clienteCidade', ''],
  ])('aponta o campo %s inválido', (campo, valor) => {
    const resultado = dadosClienteSchema.safeParse({ ...cliente, [campo]: valor })
    expect(resultado.success).toBe(false)
    expect(resultado.error?.issues[0].path).toEqual([campo])
  })
})

describe('correções no meio do agendamento', () => {
  it('trocar o serviço limpa o móvel e o horário, mas guarda a data e os dados', () => {
    const trocado = escolherServico(completo, 'conserto')
    expect(trocado).toMatchObject({ movel: null, descricao: '', horaInicio: '', dataServico: '2030-01-10', cliente })
    expect(etapaQueFalta(trocado)).toBe(2)
    expect(paraEnviar(descrever(trocado, 'Gaveta travada')).movelId).toBeUndefined()
  })

  it('escolher de novo o mesmo serviço ou móvel não apaga nada', () => {
    expect(escolherServico(completo, 'montagem')).toEqual(completo)
    expect(escolherMovel(completo, movel)).toEqual(completo)
  })

  it('trocar o móvel ou a data pede só um novo horário', () => {
    expect(etapaQueFalta(escolherMovel(completo, { ...movel, id: 8 }))).toBe(4)
    expect(etapaQueFalta(escolherData(completo, '2030-01-11'))).toBe(4)
  })

  it('móvel fora da lista exige uma descrição', () => {
    expect(etapaQueFalta(descrever(completo, ''))).toBe(2)
    const descrito = { ...descrever(completo, 'Estante de canto com 3 portas'), horaInicio: '09:30' }
    expect(etapaQueFalta(descrito)).toBe(6)
    expect(paraEnviar(descrito)).toMatchObject({ descricaoCustomizada: 'Estante de canto com 3 portas' })
  })

  it('percorre as etapas na ordem', () => {
    expect(etapaQueFalta(RASCUNHO_VAZIO)).toBe(1)
    expect(etapaQueFalta({ ...completo, cliente: RASCUNHO_VAZIO.cliente })).toBe(5)
    expect(etapaQueFalta(completo)).toBe(6)
  })
})
