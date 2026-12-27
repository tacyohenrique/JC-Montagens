import { describe, expect, it } from 'vitest'
import { duracaoDoServico, precoInicial, textoDaDuracao } from '@/lib/pedido'
import { erroAgenda, gerarHorarios, horarioDoDia } from '@/lib/agenda'

const guardaRoupa = {
  tempoMontagemMin: 120, tempoDesmontageemMin: 45, precoMontagemDe: '120.00', precoDesmontageemDe: '70.00',
}
const semDesmontagem = { ...guardaRoupa, tempoDesmontageemMin: null, precoDesmontageemDe: null }

describe('duração do pedido', () => {
  it('usa os tempos do móvel e soma quando há montagem e desmontagem', () => {
    expect(duracaoDoServico('montagem', guardaRoupa)).toBe(120)
    expect(duracaoDoServico('desmontagem', guardaRoupa)).toBe(45)
    expect(duracaoDoServico('montagem_desmontagem', guardaRoupa)).toBe(165)
    expect(duracaoDoServico('montagem_desmontagem', semDesmontagem)).toBe(240)
  })

  it('tem um tempo para o que não está na lista', () => {
    expect(duracaoDoServico('montagem')).toBe(120)
    expect(duracaoDoServico('conserto')).toBe(60)
    expect(duracaoDoServico('conserto', null, 90)).toBe(90)
    expect(duracaoDoServico('conserto', null, 0)).toBe(60)
  })

  it('mostra o tempo por extenso', () => {
    expect([45, 60, 90, 120].map(textoDaDuracao)).toEqual(['45 min', '1h', '1h30', '2h'])
  })
})

describe('preço inicial', () => {
  it('só mostra o que está cadastrado', () => {
    expect(precoInicial('montagem', guardaRoupa)).toBe(120)
    expect(precoInicial('montagem_desmontagem', guardaRoupa)).toBe(190)
    expect(precoInicial('desmontagem', semDesmontagem)).toBeNull()
    expect(precoInicial('conserto', guardaRoupa)).toBeNull()
  })
})

describe('dois clientes no mesmo dia', () => {
  const horario = horarioDoDia('2027-01-06')
  // Um guarda-roupa de 6 portas (120 minutos) já marcado às 7h30
  const dia = { agendamentos: [{ horaInicio: '07:30:00', duracaoMin: 120 }], bloqueios: [] }
  const livres = (duracao: number) =>
    gerarHorarios(horario.abertura, horario.fechamento, 60).filter((h) => !erroAgenda(horario, h, duracao, dia))

  it.each([
    [45, '10:30', '15:30'],
    [60, '10:30', '15:30'],
    [120, '10:30', '14:30'],
  ])('serviço de %i minutos começa às %s e cabe até as %s', (duracao, primeiro, ultimo) => {
    expect(livres(duracao).at(0)).toBe(primeiro)
    expect(livres(duracao).at(-1)).toBe(ultimo)
  })
})
