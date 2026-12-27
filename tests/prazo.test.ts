import { describe, expect, it } from 'vitest'
import { agoraNoRecife, erroPrazo, periodoDaAgenda, taxaDoDia } from '@/lib/agenda'

// O Recife fica três horas atrás do UTC
const manha = new Date('2027-01-06T11:00:00Z') // 8h de quarta
const noite = new Date('2027-01-07T01:00:00Z') // 22h de quarta
const virada = new Date('2027-01-07T03:00:00Z') // 0h de quinta

describe('prazo para agendar', () => {
  it('lê o relógio do Recife, não o do servidor', () => {
    expect(agoraNoRecife(noite)).toEqual({ data: '2027-01-06', minutos: 22 * 60 })
    expect(agoraNoRecife(virada)).toEqual({ data: '2027-01-07', minutos: 0 })
  })

  it('esconde os horários de hoje que passaram ou estão em cima da hora', () => {
    expect(erroPrazo('2027-01-06', '07:30', manha)).toMatch(/antecedência/)
    expect(erroPrazo('2027-01-06', '09:30', manha)).toMatch(/antecedência/)
    expect(erroPrazo('2027-01-06', '10:00', manha)).toBeNull()
  })

  it('às 22h não oferece mais nada hoje, mas oferece amanhã cedo', () => {
    expect(erroPrazo('2027-01-06', '14:30', noite)).toMatch(/antecedência/)
    expect(erroPrazo('2027-01-07', '07:30', noite)).toBeNull()
  })

  it('na virada do dia o dia anterior sai da agenda', () => {
    expect(erroPrazo('2027-01-06', undefined, virada)).toMatch(/passou/)
    expect(erroPrazo('2027-01-07', undefined, virada)).toBeNull()
  })

  it('não aceita data longe demais', () => {
    const { primeiro, ultimo } = periodoDaAgenda(manha)
    expect([primeiro, ultimo]).toEqual(['2027-01-06', '2027-04-06'])
    expect(erroPrazo(ultimo, undefined, manha)).toBeNull()
    expect(erroPrazo('2027-04-07', undefined, manha)).toMatch(/90 dias/)
    expect(erroPrazo('2036-12-10', undefined, manha)).toMatch(/90 dias/)
  })

  it('cobra a taxa só no domingo', () => {
    expect(taxaDoDia('2027-01-10')).toBe(20)
    expect(taxaDoDia('2027-01-11')).toBe(0)
  })
})
