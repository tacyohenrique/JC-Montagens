import { and, eq, isNull, ne, or, sql } from 'drizzle-orm'
import { db, type DB } from '@/lib/db'
import { agendamentos, bloqueiosAgenda, moveis, servicos } from '@/lib/db/schema'
import { erroAgenda, horarioDoDia } from './agenda'
import { dependeDoMovel, duracaoDoServico } from './pedido'

type Transaction = Parameters<Parameters<DB['transaction']>[0]>[0]

/** Trava transacional por dia; as consultas de disponibilidade vêm depois da trava.
 * READ COMMITTED garante que quem esperou enxergue os agendamentos já confirmados.
 * A chave de oito dígitos identifica a data sem colisão no namespace da agenda.
 */
export async function travarDia(tx: Transaction, data: string) {
  const chave = Number(data.replaceAll('-', ''))
  await tx.execute(sql`SELECT pg_advisory_xact_lock(19011, ${chave}::integer)`)
}

export async function consultarAgenda(
  conexao: Pick<DB, 'select'>, data: string, ignorarId?: number
) {
  const reservas = await conexao.select().from(agendamentos).where(and(
    eq(agendamentos.dataServico, data),
    // Registros antigos podem ter status nulo; só cancelados liberam o horário.
    or(ne(agendamentos.status, 'cancelado'), isNull(agendamentos.status)),
    ignorarId === undefined ? undefined : ne(agendamentos.id, ignorarId)
  ))
  const bloqueios = await conexao.select().from(bloqueiosAgenda)
    .where(eq(bloqueiosAgenda.data, data))
  return { agendamentos: reservas, bloqueios }
}

/** Calcula a duração com os tempos cadastrados. Devolve null quando o móvel não existe mais. */
export async function duracaoDoPedido(
  conexao: Pick<DB, 'select'>, tipo: typeof servicos.$inferSelect['tipo'], movelId?: number | null
): Promise<number | null> {
  if (dependeDoMovel(tipo)) {
    if (!movelId) return duracaoDoServico(tipo)
    const [movel] = await conexao.select().from(moveis)
      .where(and(eq(moveis.id, movelId), eq(moveis.ativo, true)))
    return movel ? duracaoDoServico(tipo, movel) : null
  }
  // Mais de um serviço do mesmo tipo: reserva o maior tempo.
  const cadastrados = await conexao.select({ tempo: servicos.tempoEstimadoMin }).from(servicos)
    .where(and(eq(servicos.tipo, tipo), eq(servicos.ativo, true)))
  return duracaoDoServico(tipo, null, Math.max(0, ...cadastrados.map(s => s.tempo ?? 0)))
}

export type AtualizacaoAgendamento = Partial<Pick<typeof agendamentos.$inferInsert,
  'status' | 'valorCombinado' | 'observacoes'>>

/** As duas rotas administrativas passam por aqui; reativar equivale a reservar.
 * Alterações que não reocupam a agenda podem corrigir um registro histórico.
 */
export async function atualizarAgendamento(id: number, dados: AtualizacaoAgendamento) {
  return db.transaction(async tx => {
    const [referencia] = await tx.select({ data: agendamentos.dataServico })
      .from(agendamentos).where(eq(agendamentos.id, id))
    if (!referencia) return { tipo: 'nao-encontrado' } as const

    await travarDia(tx, referencia.data)
    // Outra requisição pode ter cancelado, reativado ou excluído enquanto aguardávamos.
    const [atual] = await tx.select().from(agendamentos).where(eq(agendamentos.id, id))
    if (!atual) return { tipo: 'nao-encontrado' } as const

    if (atual.status === 'cancelado' && dados.status && dados.status !== 'cancelado') {
      const dia = await consultarAgenda(tx, atual.dataServico, id)
      const erro = erroAgenda(horarioDoDia(atual.dataServico), atual.horaInicio, atual.duracaoMin, dia)
      if (erro) return { tipo: 'indisponivel', erro } as const
    }

    const [atualizado] = await tx.update(agendamentos)
      .set({ ...dados, atualizadoEm: new Date() }).where(eq(agendamentos.id, id)).returning()
    if (!atualizado) return { tipo: 'nao-encontrado' } as const
    return { tipo: 'ok', atualizado } as const
  }, { isolationLevel: 'read committed' })
}

export async function excluirAgendamento(id: number) {
  return db.transaction(async tx => {
    const [referencia] = await tx.select({ data: agendamentos.dataServico })
      .from(agendamentos).where(eq(agendamentos.id, id))
    if (!referencia) return
    await travarDia(tx, referencia.data)
    await tx.delete(agendamentos).where(eq(agendamentos.id, id))
  }, { isolationLevel: 'read committed' })
}
