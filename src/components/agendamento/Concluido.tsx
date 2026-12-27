import Link from 'next/link'
import { Calendar, CheckCircle2, User } from 'lucide-react'
import { getWhatsAppUrl } from '@/lib/constants'
import type { Rascunho } from '@/lib/rascunho'
import { formatDate } from '@/lib/utils'
import { ID_TITULO, classeBotaoSecundario } from './partes'

export function Concluido({ numero, rascunho }: { numero: string; rascunho: Rascunho }) {
  return (
    <div className="text-center space-y-6 text-gray-900 dark:text-white">
      <CheckCircle2 aria-hidden="true" className="w-16 h-16 text-green-600 mx-auto" />
      <div>
        <h2 id={ID_TITULO} tabIndex={-1} className="text-3xl font-bold mb-2 focus:outline-none">Agendamento recebido!</h2>
        <p className="text-2xl font-semibold text-amarelo-escuro dark:text-amarelo">{numero}</p>
      </div>
      <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-lg space-y-3 text-left">
        <p className="flex items-center gap-3">
          <Calendar aria-hidden="true" className="w-5 h-5 text-amarelo-escuro dark:text-amarelo" />
          {formatDate(rascunho.dataServico)} às {rascunho.horaInicio}
        </p>
        <p className="flex items-center gap-3">
          <User aria-hidden="true" className="w-5 h-5 text-amarelo-escuro dark:text-amarelo" />
          {rascunho.cliente.clienteNome}
        </p>
      </div>
      <p className="text-gray-600 dark:text-gray-400">
        Em breve o montador entra em contato pelo WhatsApp para confirmar o valor e o horário.
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        <a
          href={getWhatsAppUrl(`Olá! Acabei de fazer o agendamento ${numero} pelo site.`)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 bg-green-700 text-white py-3 px-4 rounded-lg font-semibold hover:bg-green-800"
        >
          Avisar pelo WhatsApp
        </a>
        <Link href="/" className={`flex-1 ${classeBotaoSecundario}`}>Voltar ao início</Link>
      </div>
    </div>
  )
}
