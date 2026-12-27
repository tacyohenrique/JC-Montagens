import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { lerId } from '@/lib/api-auth'
import { AGENDAMENTO } from '@/lib/constants'
import { consultarAgenda, duracaoDoPedido } from '@/lib/agenda-db'
import { dataAgendaValida, erroAgenda, erroPrazo, horarioDoDia, gerarHorarios, horaParaMinutos, minutosParaHora, taxaDoDia } from '@/lib/agenda'
import { tipoServicoEnum } from '@/lib/db/schema'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const data = searchParams.get('data')
    const tipo = tipoServicoEnum.enumValues.find(t => t === searchParams.get('tipoServico'))
    const movelId = searchParams.get('movelId')
    if (!data || !dataAgendaValida(data)) {
      return NextResponse.json({ error: 'Data inválida' }, { status: 400 })
    }
    if (!tipo || (movelId !== null && lerId(movelId) === null)) {
      return NextResponse.json({ error: 'Serviço inválido' }, { status: 400 })
    }
    const foraDoPrazo = erroPrazo(data)
    if (foraDoPrazo) return NextResponse.json({ error: foraDoPrazo }, { status: 400 })
    const duracao = await duracaoDoPedido(db, tipo, movelId === null ? null : lerId(movelId))
    if (duracao === null) {
      return NextResponse.json({ error: 'Este móvel saiu da lista. Escolha outro.' }, { status: 400 })
    }

    const horario = horarioDoDia(data)
    const taxaAdicional = taxaDoDia(data)
    const dia = await consultarAgenda(db, data)
    const motivo = dia.bloqueios.some(b => b.diaInteiro)
      ? 'Dia indisponível'
      : dia.agendamentos.length >= AGENDAMENTO.maxPorDia ? 'Dia lotado' : null
    const slotsDisponiveis = motivo ? [] :
      gerarHorarios(horario.abertura, horario.fechamento, 60)
        .filter(slot => !erroPrazo(data, slot) && !erroAgenda(horario, slot, duracao, dia))

    const slotsOcupados = new Set<string>()
    const ocupar = (inicio: number, fim: number) => {
      for (let t = inicio; t < fim && t < 1440; t++) slotsOcupados.add(minutosParaHora(t))
    }
    for (const ag of dia.agendamentos) {
      const inicio = horaParaMinutos(ag.horaInicio)
      ocupar(inicio, inicio + ag.duracaoMin + AGENDAMENTO.intervaloEntreServicosMin)
    }
    for (const b of dia.bloqueios) {
      if (!b.diaInteiro && b.horaInicio && b.horaFim) {
        ocupar(horaParaMinutos(b.horaInicio), horaParaMinutos(b.horaFim))
      }
    }

    return NextResponse.json({
      data,
      disponivel: slotsDisponiveis.length > 0,
      taxaAdicional,
      duracaoMin: duracao,
      slotsDisponiveis,
      horario: { abertura: horario.abertura, fechamento: horario.fechamento },
      agendamentosRestantes: motivo ? 0 : AGENDAMENTO.maxPorDia - dia.agendamentos.length,
      slotsOcupados: Array.from(slotsOcupados),
      totalAgendamentos: dia.agendamentos.length,
      ...(motivo ? { motivo } : {}),
    })
  } catch (error) {
    console.error('Erro em disponibilidade:', error)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
