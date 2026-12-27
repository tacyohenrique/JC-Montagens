import { afterEach, describe, expect, it, vi } from 'vitest'
import { checkRateLimit, getClientIP, limparRateLimit } from '@/lib/rateLimit'

const pedido = (encaminhado?: string) =>
  new Request('http://localhost', { headers: encaminhado ? { 'x-forwarded-for': encaminhado } : {} })

afterEach(() => vi.unstubAllEnvs())

describe('endereço do cliente', () => {
  it('ignora o que o cliente inventou no começo do cabeçalho', () => {
    expect(getClientIP(pedido('1.1.1.1, 203.0.113.9'))).toBe('203.0.113.9')
    expect(getClientIP(pedido('203.0.113.9'))).toBe('203.0.113.9')
    expect(getClientIP(pedido())).toBe('127.0.0.1')
  })

  it('pula os proxies configurados', () => {
    vi.stubEnv('PROXIES_CONFIAVEIS', '2')
    expect(getClientIP(pedido('1.1.1.1, 203.0.113.9, 10.0.0.1'))).toBe('203.0.113.9')
  })
})

describe('limite de tentativas', () => {
  it('bloqueia na sexta e volta depois de um login certo', async () => {
    for (let i = 0; i < 5; i++) expect((await checkRateLimit('203.0.113.1', 'login')).allowed).toBe(true)
    expect((await checkRateLimit('203.0.113.1', 'login')).allowed).toBe(false)
    expect((await checkRateLimit('203.0.113.2', 'login')).allowed).toBe(true)
    limparRateLimit('203.0.113.1', 'login')
    expect((await checkRateLimit('203.0.113.1', 'login')).allowed).toBe(true)
  })
})
