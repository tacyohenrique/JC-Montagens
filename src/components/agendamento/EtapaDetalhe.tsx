import { useState } from 'react'
import { CATEGORIAS } from '@/lib/constants'
import { duracaoDoServico, precoInicial, servicoPorId, textoDaDuracao, type MovelDoPedido } from '@/lib/pedido'
import { DESCRICAO_MINIMA, type Rascunho } from '@/lib/rascunho'
import { useBusca } from '@/lib/useBusca'
import { formatCurrency } from '@/lib/utils'
import { FalhaAoCarregar, Titulo, classeBotao, classeBotaoSecundario, classeCampo, classeOpcao, classeRotulo } from './partes'

interface Props {
  rascunho: Rascunho
  aoEscolherMovel: (movel: MovelDoPedido) => void
  aoDescrever: (descricao: string) => void
  aoAvancar: () => void
}

function Descricao({ rascunho, aoDescrever, aoAvancar, titulo, ajuda, exemplo }: Omit<Props, 'aoEscolherMovel'> & {
  titulo: string
  ajuda: string
  exemplo: string
}) {
  const faltam = DESCRICAO_MINIMA - rascunho.descricao.trim().length
  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); if (faltam <= 0) aoAvancar() }}>
      <Titulo ajuda={ajuda}>{titulo}</Titulo>
      <div>
        <label htmlFor="descricao" className={classeRotulo}>Descrição *</label>
        <textarea
          id="descricao"
          value={rascunho.descricao}
          maxLength={500}
          aria-describedby="descricao-ajuda"
          onChange={(e) => aoDescrever(e.target.value)}
          placeholder={exemplo}
          className={`${classeCampo} min-h-32`}
        />
        <p id="descricao-ajuda" className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          Escreva pelo menos {DESCRICAO_MINIMA} letras. Quanto mais detalhes, melhor.
        </p>
      </div>
      <button type="submit" disabled={faltam > 0} className={classeBotao}>Próximo →</button>
    </form>
  )
}

export function EtapaDetalhe(props: Props) {
  const acao = servicoPorId(props.rascunho.tipoServico)?.acao
  if (acao) return <EscolhaDoMovel {...props} acao={acao} />
  return (
    <Descricao
      {...props}
      titulo="Descreva o serviço"
      ajuda="Conte o que precisa ser feito"
      exemplo="Ex.: guarda-roupa com gaveta travada e dobradiça solta"
    />
  )
}

const semAcento = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function EscolhaDoMovel({ acao, ...props }: Props & { acao: string }) {
  const { rascunho, aoEscolherMovel } = props
  const [foraDaLista, setForaDaLista] = useState(Boolean(rascunho.descricao))
  const [busca, setBusca] = useState('')
  const { carregando, dados, erro, tentarDeNovo } = useBusca<{ data: MovelDoPedido[] }>('/api/moveis')

  if (foraDaLista) {
    return (
      <div className="space-y-4">
        <Descricao
          {...props}
          titulo={`Qual móvel você quer ${acao}?`}
          ajuda="Descreva o móvel para o montador saber o que levar"
          exemplo="Ex.: estante de canto com 3 portas, cerca de 2 metros de altura"
        />
        <button type="button" onClick={() => setForaDaLista(false)} className={`w-full ${classeBotaoSecundario}`}>
          Escolher da lista
        </button>
      </div>
    )
  }

  const moveis = (dados?.data ?? []).filter((m) =>
    semAcento(`${m.nome} ${CATEGORIAS[m.categoria] ?? ''}`).includes(semAcento(busca.trim()))
  )

  return (
    <div className="space-y-6">
      <Titulo ajuda="Busque na nossa lista ou descreva o seu móvel">{`Qual móvel você quer ${acao}?`}</Titulo>

      {erro ? (
        <FalhaAoCarregar mensagem={erro} assunto="a lista de móveis" tentarDeNovo={tentarDeNovo} />
      ) : (
        <>
          <div>
            <label htmlFor="busca-movel" className={classeRotulo}>Buscar móvel</label>
            <input
              id="busca-movel"
              type="search"
              placeholder="Ex.: guarda-roupa"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className={classeCampo}
            />
          </div>
          {carregando && <p role="status" className="text-center py-8">Carregando móveis...</p>}
          {!carregando && moveis.length === 0 && (
            <p role="status" className="text-center py-4 text-gray-700 dark:text-gray-300">
              Nenhum móvel encontrado. Use o botão abaixo para descrever o seu.
            </p>
          )}
          {moveis.length > 0 && (
            <ul className="space-y-2 max-h-96 overflow-y-auto p-1">
              {moveis.map((movel) => {
                const preco = precoInicial(rascunho.tipoServico, movel)
                return (
                  <li key={movel.id}>
                    <button
                      type="button"
                      aria-pressed={rascunho.movel?.id === movel.id}
                      onClick={() => aoEscolherMovel(movel)}
                      className={`w-full p-4 text-left ${classeOpcao(rascunho.movel?.id === movel.id)}`}
                    >
                      <span className="block font-semibold">{movel.nome}</span>
                      <span className="block text-sm text-gray-600 dark:text-gray-400">
                        {CATEGORIAS[movel.categoria] ?? movel.categoria}
                        {' • '}
                        {preco === null ? 'Preço a combinar' : `A partir de ${formatCurrency(preco)}`}
                        {' • '}
                        {textoDaDuracao(duracaoDoServico(rascunho.tipoServico, movel))}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      <button type="button" onClick={() => setForaDaLista(true)} className={`w-full ${classeBotaoSecundario}`}>
        Meu móvel não está na lista
      </button>
    </div>
  )
}
