import { getWhatsAppUrl } from '@/lib/constants'

export const ID_TITULO = 'titulo-etapa'

export const classeBotao =
  'w-full bg-amarelo text-black py-3 px-4 rounded-lg font-semibold hover:bg-yellow-400 disabled:opacity-50'
export const classeBotaoSecundario =
  'inline-block text-center py-3 px-4 border-2 border-gray-400 dark:border-gray-500 rounded-lg font-semibold text-gray-900 dark:text-white hover:border-amarelo'
export const classeCampo =
  'w-full p-3 border border-gray-400 dark:border-gray-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-amarelo dark:bg-gray-800 dark:text-white'
export const classeRotulo = 'block text-sm font-semibold text-gray-900 dark:text-white mb-2'

/** Borda de uma opção: amarela quando escolhida. */
export const classeOpcao = (escolhida: boolean) =>
  `rounded-lg border-2 transition-colors text-gray-900 dark:text-white ${
    escolhida ? 'border-amarelo bg-amarelo/10' : 'border-gray-300 dark:border-gray-600 hover:border-amarelo'
  }`

export function Titulo({ children, ajuda }: { children: React.ReactNode; ajuda: string }) {
  return (
    <div>
      <h2
        id={ID_TITULO}
        tabIndex={-1}
        className="text-2xl font-bold text-gray-900 dark:text-white mb-2 focus:outline-none"
      >
        {children}
      </h2>
      <p className="text-gray-600 dark:text-gray-400">{ajuda}</p>
    </div>
  )
}

/** Falha ao carregar: nunca diz que "não há horário", oferece repetir ou falar com a empresa. */
export function FalhaAoCarregar({ mensagem, assunto, tentarDeNovo }: {
  mensagem: string
  assunto: string
  tentarDeNovo: () => void
}) {
  return (
    <div role="alert" className="p-4 bg-red-50 border border-red-300 rounded-lg text-red-800 space-y-4">
      <p>{mensagem} O que você já preencheu continua guardado.</p>
      <div className="flex flex-col sm:flex-row gap-3">
        <button type="button" onClick={tentarDeNovo} className="py-3 px-4 rounded-lg font-semibold bg-red-700 text-white hover:bg-red-800">
          Tentar de novo
        </button>
        <a
          href={getWhatsAppUrl(`Olá! Quero agendar pelo site, mas ${assunto} não carregou.`)}
          target="_blank"
          rel="noopener noreferrer"
          className="py-3 px-4 rounded-lg font-semibold text-center border-2 border-red-700 hover:bg-red-100"
        >
          Falar pelo WhatsApp
        </a>
      </div>
    </div>
  )
}

export function AvisoDomingo({ taxa }: { taxa: number }) {
  return (
    <p className="p-4 bg-yellow-50 border border-yellow-300 rounded-lg text-sm text-yellow-900">
      Aos domingos há uma taxa adicional de <strong>R$ {taxa}</strong>.
    </p>
  )
}
