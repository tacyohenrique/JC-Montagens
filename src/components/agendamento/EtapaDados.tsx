import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { formatarTelefone } from '@/lib/utils'
import { CIDADES } from '@/lib/pedido'
import type { Rascunho } from '@/lib/rascunho'
import { dadosClienteSchema } from '@/lib/validations/agendamento-form'
import { Titulo, classeBotao, classeCampo, classeRotulo } from './partes'

type Cliente = Rascunho['cliente']
type Campo = keyof Cliente

export function EtapaDados({ cliente, aoMudar, aoAvancar }: {
  cliente: Cliente
  aoMudar: (cliente: Cliente) => void
  aoAvancar: (cliente: Cliente) => void
}) {
  const { register, getValues, setValue, handleSubmit, formState: { errors } } = useForm<Cliente>({
    // Os campos começam vazios; a cidade só vira uma das opções depois de escolhida
    resolver: zodResolver(dadosClienteSchema) as never,
    defaultValues: cliente,
  })

  const ligar = (nome: Campo) => ({
    id: nome,
    className: classeCampo,
    'aria-invalid': !!errors[nome],
    'aria-describedby': errors[nome] ? `${nome}-erro` : undefined,
  })
  const erro = (nome: Campo) => errors[nome] && (
    <p id={`${nome}-erro`} role="alert" className="text-red-700 dark:text-red-400 text-sm mt-1">{errors[nome].message}</p>
  )

  return (
    <div className="space-y-6">
      <Titulo ajuda="Usamos só para confirmar o agendamento">Seus dados</Titulo>

      <form
        noValidate
        onChange={() => aoMudar(getValues())}
        onSubmit={handleSubmit(() => aoAvancar(getValues()))}
        className="space-y-4"
      >
        <div>
          <label htmlFor="clienteNome" className={classeRotulo}>Nome *</label>
          <input {...ligar('clienteNome')} {...register('clienteNome')} type="text" autoComplete="name" />
          {erro('clienteNome')}
        </div>
        <div>
          <label htmlFor="clienteTelefone" className={classeRotulo}>Telefone *</label>
          <input
            {...ligar('clienteTelefone')}
            {...register('clienteTelefone', {
              onChange: (e) => setValue('clienteTelefone', formatarTelefone(e.target.value)),
            })}
            type="tel"
            autoComplete="tel"
            placeholder="(81) 99999-9999"
          />
          {erro('clienteTelefone')}
        </div>
        <div>
          <label htmlFor="clienteEmail" className={classeRotulo}>E-mail</label>
          <input {...ligar('clienteEmail')} {...register('clienteEmail')} type="email" autoComplete="email" />
          {erro('clienteEmail')}
        </div>
        <div>
          <label htmlFor="clienteCidade" className={classeRotulo}>Cidade *</label>
          <select {...ligar('clienteCidade')} {...register('clienteCidade')}>
            <option value="">Selecione...</option>
            {Object.entries(CIDADES).map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
          </select>
          {erro('clienteCidade')}
        </div>
        <div>
          <label htmlFor="clienteEndereco" className={classeRotulo}>Endereço *</label>
          <input
            {...ligar('clienteEndereco')}
            {...register('clienteEndereco')}
            type="text"
            autoComplete="street-address"
            placeholder="Rua, número e bairro"
          />
          {erro('clienteEndereco')}
        </div>
        <div>
          <label htmlFor="clienteComplemento" className={classeRotulo}>Complemento</label>
          <input {...ligar('clienteComplemento')} {...register('clienteComplemento')} type="text" placeholder="Apto, bloco..." />
          {erro('clienteComplemento')}
        </div>
        <div>
          <label htmlFor="clienteObservacoes" className={classeRotulo}>Observações</label>
          <textarea {...ligar('clienteObservacoes')} {...register('clienteObservacoes')} rows={3} placeholder="Algo que devemos saber?" />
          {erro('clienteObservacoes')}
        </div>
        <button type="submit" className={classeBotao}>Próximo →</button>
      </form>
    </div>
  )
}
