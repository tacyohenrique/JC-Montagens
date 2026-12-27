import { SERVICOS, type ServicoId } from '@/lib/pedido'
import { Titulo, classeOpcao } from './partes'

export function EtapaServico({ escolhido, aoEscolher }: {
  escolhido: string
  aoEscolher: (id: ServicoId) => void
}) {
  return (
    <div className="space-y-6">
      <Titulo ajuda="Escolha o tipo de serviço que deseja agendar">Qual serviço você precisa?</Titulo>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {SERVICOS.map((servico) => (
          <button
            key={servico.id}
            type="button"
            aria-pressed={escolhido === servico.id}
            onClick={() => aoEscolher(servico.id)}
            className={`p-5 text-left ${classeOpcao(escolhido === servico.id)}`}
          >
            <span aria-hidden="true" className="block text-4xl mb-3">{servico.icone}</span>
            <span className="font-semibold">{servico.nome}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
