import { textoDaDuracao } from '@/lib/pedido'
import type { Rascunho } from '@/lib/rascunho'
import { useBusca } from '@/lib/useBusca'
import { AvisoDomingo, FalhaAoCarregar, Titulo, classeBotaoSecundario, classeOpcao } from './partes'

interface Disponibilidade {
  slotsDisponiveis: string[]
  duracaoMin: number
  taxaAdicional: number
}

export function EtapaHorario({ rascunho, aoEscolher, trocarData }: {
  rascunho: Rascunho
  aoEscolher: (hora: string) => void
  trocarData: () => void
}) {
  const consulta = new URLSearchParams({ data: rascunho.dataServico, tipoServico: rascunho.tipoServico })
  if (rascunho.movel) consulta.set('movelId', String(rascunho.movel.id))
  const { carregando, dados, erro, tentarDeNovo } = useBusca<Disponibilidade>(`/api/disponibilidade?${consulta}`)

  return (
    <div className="space-y-6">
      <Titulo ajuda={dados ? `Reservamos cerca de ${textoDaDuracao(dados.duracaoMin)} para o serviço` : 'Selecione o melhor horário para você'}>
        Escolha o horário
      </Titulo>

      {carregando && <p role="status" className="text-center py-8">Carregando horários...</p>}
      {erro && <FalhaAoCarregar mensagem={erro} assunto="a lista de horários" tentarDeNovo={tentarDeNovo} />}
      {dados && dados.taxaAdicional > 0 && <AvisoDomingo taxa={dados.taxaAdicional} />}
      {dados && dados.slotsDisponiveis.length === 0 && (
        <p role="status" className="p-4 bg-yellow-50 border border-yellow-300 rounded-lg text-yellow-900">
          Este dia não tem mais horário livre para esse serviço. Escolha outra data.
        </p>
      )}
      {dados && dados.slotsDisponiveis.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
          {dados.slotsDisponiveis.map((hora) => (
            <button
              key={hora}
              type="button"
              aria-pressed={rascunho.horaInicio === hora}
              onClick={() => aoEscolher(hora)}
              className={`p-3 font-semibold ${classeOpcao(rascunho.horaInicio === hora)}`}
            >
              {hora}
            </button>
          ))}
        </div>
      )}
      {!carregando && (
        <button type="button" onClick={trocarData} className={`w-full ${classeBotaoSecundario}`}>
          Escolher outra data
        </button>
      )}
    </div>
  )
}
