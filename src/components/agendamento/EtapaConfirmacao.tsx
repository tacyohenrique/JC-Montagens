import { taxaDoDia } from '@/lib/agenda'
import { CIDADES, precoInicial, servicoPorId } from '@/lib/pedido'
import type { Rascunho } from '@/lib/rascunho'
import { formatCurrency } from '@/lib/utils'
import { Titulo, classeBotao } from './partes'

export function EtapaConfirmacao({ rascunho, enviando, erro, alterar, confirmar }: {
  rascunho: Rascunho
  enviando: boolean
  erro: string
  alterar: (etapa: number) => void
  confirmar: () => void
}) {
  const { cliente, movel, descricao, dataServico, horaInicio, tipoServico } = rascunho
  const preco = precoInicial(tipoServico, movel)
  const taxa = taxaDoDia(dataServico)
  const data = new Date(dataServico + 'T00:00:00Z').toLocaleDateString('pt-BR', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
  })

  const linhas: { nome: string; valor: string; etapa?: number }[] = [
    { nome: 'Serviço', valor: servicoPorId(tipoServico)?.nome ?? '', etapa: 1 },
    { nome: movel ? 'Móvel' : 'Descrição', valor: movel?.nome ?? descricao, etapa: 2 },
    { nome: 'Data', valor: data, etapa: 3 },
    { nome: 'Horário', valor: horaInicio, etapa: 4 },
    { nome: 'Nome', valor: cliente.clienteNome, etapa: 5 },
    { nome: 'Telefone', valor: cliente.clienteTelefone, etapa: 5 },
    {
      nome: 'Endereço',
      valor: [cliente.clienteEndereco, cliente.clienteComplemento, CIDADES[cliente.clienteCidade]].filter(Boolean).join(', '),
      etapa: 5,
    },
    ...(cliente.clienteObservacoes ? [{ nome: 'Observações', valor: cliente.clienteObservacoes, etapa: 5 }] : []),
    { nome: 'Valor', valor: preco === null ? 'A combinar pelo WhatsApp' : `A partir de ${formatCurrency(preco)}` },
    ...(taxa ? [{ nome: 'Taxa de domingo', valor: `+ ${formatCurrency(taxa)}` }] : []),
  ]

  return (
    <div className="space-y-6">
      <Titulo ajuda="Verifique os dados antes de confirmar">Confira seu agendamento</Titulo>

      {erro && (
        <p role="alert" className="p-4 bg-red-50 border border-red-300 rounded-lg text-red-800">{erro}</p>
      )}

      <dl className="bg-gray-50 dark:bg-gray-800 px-4 rounded-lg divide-y divide-gray-200 dark:divide-gray-700">
        {linhas.map(({ nome, valor, etapa }) => (
          <div key={nome} className="py-3 grid grid-cols-[1fr_auto] gap-x-3 items-center">
            <dt className="text-sm text-gray-600 dark:text-gray-400">{nome}</dt>
            <dd className="col-start-1 font-semibold text-gray-900 dark:text-white break-words min-w-0">{valor}</dd>
            {etapa && (
              <dd className="col-start-2 row-start-1 row-span-2">
                <button
                  type="button"
                  disabled={enviando}
                  onClick={() => alterar(etapa)}
                  aria-label={`Alterar ${nome.toLowerCase()}`}
                  className="min-h-11 px-3 text-sm font-semibold underline text-gray-900 dark:text-white disabled:opacity-50"
                >
                  Alterar
                </button>
              </dd>
            )}
          </div>
        ))}
      </dl>

      <p className="p-4 bg-yellow-50 border border-yellow-300 rounded-lg text-sm text-yellow-900">
        O montador confirma o valor final pelo WhatsApp antes do serviço.
      </p>

      <button type="button" onClick={confirmar} disabled={enviando} className={classeBotao}>
        {enviando ? 'Confirmando...' : 'Confirmar agendamento'}
      </button>
    </div>
  )
}
