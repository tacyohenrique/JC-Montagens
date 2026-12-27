import { z } from 'zod'

/** Dados pessoais do formulário de agendamento. */
export const dadosClienteSchema = z.object({
  clienteNome: z.string()
    .min(3, 'Nome deve ter pelo menos 3 caracteres')
    .max(100, 'Máximo 100 caracteres'),
  clienteTelefone: z.string()
    .regex(/^\(\d{2}\)\s\d{4,5}-\d{4}$/, 'Formato: (81) 99999-9999'),
  clienteEmail: z.string()
    .email('Email inválido')
    .optional()
    .or(z.literal('')),
  clienteCidade: z.enum(['jaboatao', 'recife', 'cabo'] as const, {
    error: 'Selecione uma cidade',
  }),
  clienteEndereco: z.string()
    .min(10, 'Endereço incompleto')
    .max(200, 'Máximo 200 caracteres'),
  clienteComplemento: z.string()
    .max(100, 'Máximo 100 caracteres')
    .optional(),
  clienteObservacoes: z.string()
    .max(500, 'Máximo 500 caracteres')
    .optional()
})

export type DadosCliente = z.infer<typeof dadosClienteSchema>
