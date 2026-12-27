import type { Metadata } from 'next'
import { Agendamento } from '@/components/agendamento/Agendamento'

export const metadata: Metadata = {
  title: 'Agendar serviço',
  description: 'Escolha o serviço, o dia e o horário da montagem ou desmontagem dos seus móveis.',
}

export default function AgendamentoPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-gray-950 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <h1 className="sr-only">Agendar serviço</h1>
        <Agendamento />
      </div>
    </div>
  )
}
