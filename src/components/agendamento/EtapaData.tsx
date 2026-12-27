import { useState } from 'react'
import { erroPrazo, gerarHorarios, horarioDoDia, periodoDaAgenda, taxaDoDia } from '@/lib/agenda'
import { HORARIOS } from '@/lib/constants'
import { AvisoDomingo, Titulo } from './partes'

/** O dia ainda tem algum horário dentro do prazo? Usa a mesma regra da API. */
function diaAberto(data: string): boolean {
  const { abertura, fechamento } = horarioDoDia(data)
  return gerarHorarios(abertura, fechamento, 60).some((hora) => erroPrazo(data, hora) === null)
}

const doisDigitos = (n: number) => String(n).padStart(2, '0')
// As datas são só dia, mês e ano; em UTC, o fuso do aparelho não muda o dia
const formatar = (data: string, opcoes: Intl.DateTimeFormatOptions) =>
  new Date(data + 'T00:00:00Z').toLocaleDateString('pt-BR', { ...opcoes, timeZone: 'UTC' })

const classeSeta =
  'w-11 h-11 border border-gray-400 dark:border-gray-500 rounded text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-40'

export function EtapaData({ escolhida, aoEscolher }: { escolhida: string; aoEscolher: (data: string) => void }) {
  const { primeiro, ultimo } = periodoDaAgenda()
  const [mes, setMes] = useState((escolhida >= primeiro ? escolhida : primeiro).slice(0, 7))

  const [ano, numero] = mes.split('-').map(Number)
  const vazios = new Date(Date.UTC(ano, numero - 1, 1)).getUTCDay()
  const total = new Date(Date.UTC(ano, numero, 0)).getUTCDate()
  const mudarMes = (passo: number) => setMes(new Date(Date.UTC(ano, numero - 1 + passo, 1)).toISOString().slice(0, 7))

  return (
    <div className="space-y-6">
      <Titulo ajuda="Selecione o dia que preferir">Escolha a data</Titulo>

      <div className="flex justify-between items-center">
        <p aria-live="polite" className="font-semibold text-gray-900 dark:text-white">
          {formatar(`${mes}-01`, { month: 'long', year: 'numeric' })}
        </p>
        <div className="flex gap-2">
          <button type="button" aria-label="Mês anterior" disabled={mes <= primeiro.slice(0, 7)} onClick={() => mudarMes(-1)} className={classeSeta}>←</button>
          <button type="button" aria-label="Próximo mês" disabled={mes >= ultimo.slice(0, 7)} onClick={() => mudarMes(1)} className={classeSeta}>→</button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((dia) => (
          <div key={dia} aria-hidden="true" className="text-center font-semibold text-gray-600 dark:text-gray-400 text-xs sm:text-sm py-2">
            {dia}
          </div>
        ))}
        {Array.from({ length: vazios }, (_, i) => <div key={`vazio-${i}`} />)}
        {Array.from({ length: total }, (_, i) => {
          const data = `${mes}-${doisDigitos(i + 1)}`
          const aberto = diaAberto(data)
          const taxa = taxaDoDia(data)
          return (
            <button
              key={data}
              type="button"
              disabled={!aberto}
              onClick={() => aoEscolher(data)}
              aria-pressed={escolhida === data}
              aria-label={formatar(data, { weekday: 'long', day: 'numeric', month: 'long' }) + (taxa ? `, taxa de R$ ${taxa}` : '')}
              className={`min-h-11 rounded text-sm font-semibold ${
                escolhida === data
                  ? 'bg-amarelo text-black'
                  : aberto
                  ? 'border border-gray-400 dark:border-gray-500 text-gray-900 dark:text-white hover:border-amarelo'
                  : 'text-gray-400 dark:text-gray-600 cursor-not-allowed'
              } ${taxa && aberto ? 'ring-2 ring-yellow-400' : ''}`}
            >
              {i + 1}
            </button>
          )
        })}
      </div>

      <AvisoDomingo taxa={HORARIOS.domingo.taxaAdicional} />
    </div>
  )
}
