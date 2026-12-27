// Rate limiting using in-memory store
// Redis é opcional - usar apenas se REDIS_URL estiver configurado

interface RateLimitConfig {
  maxRequests: number
  windowSeconds: number
}

const LIMITS: Record<string, RateLimitConfig> = {
  contato: { maxRequests: 3, windowSeconds: 600 },       // 3 req / 10 min
  agendamento: { maxRequests: 5, windowSeconds: 1800 },  // 5 req / 30 min
  avaliacao: { maxRequests: 3, windowSeconds: 600 },     // 3 req / 10 min
  login: { maxRequests: 5, windowSeconds: 900 },         // 5 erros / 15 min por endereço de rede
  loginConta: { maxRequests: 20, windowSeconds: 900 },   // 20 erros / 15 min por e-mail
  geral: { maxRequests: 60, windowSeconds: 60 },         // 60 req / 1 min
}

// In-memory store
const memoryStore = new Map<string, { count: number; resetAt: number }>()

export async function checkRateLimit(
  ip: string,
  type: keyof typeof LIMITS = 'geral'
): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
  const config = LIMITS[type] || LIMITS.geral
  const key = `rl:${type}:${ip}`
  const now = Date.now()

  // Usar in-memory store
  const entry = memoryStore.get(key)
  if (memoryStore.size > 5000) {
    for (const [chave, { resetAt }] of memoryStore) if (resetAt < now) memoryStore.delete(chave)
  }
  if (!entry || entry.resetAt < now) {
    memoryStore.set(key, { count: 1, resetAt: now + config.windowSeconds * 1000 })
    return {
      allowed: true,
      remaining: config.maxRequests - 1,
      resetAt: now + config.windowSeconds * 1000,
    }
  }

  if (entry.count >= config.maxRequests) {
    return { allowed: false, remaining: 0, resetAt: entry.resetAt }
  }

  entry.count++
  return {
    allowed: true,
    remaining: config.maxRequests - entry.count,
    resetAt: entry.resetAt,
  }
}

/** Esquece as tentativas, por exemplo depois de um login certo. */
export function limparRateLimit(chave: string, type: keyof typeof LIMITS) {
  memoryStore.delete(`rl:${type}:${chave}`)
}

/**
 * Endereço de quem fez o pedido. Cada proxy acrescenta no fim do cabeçalho o endereço que viu,
 * e o começo pode ter sido inventado pelo cliente. Por isso conta de trás para a frente.
 * PROXIES_CONFIAVEIS diz quantos proxies existem na frente do site (1 quando não definido).
 */
export function getClientIP(request: Request): string {
  const enderecos = (request.headers.get('x-forwarded-for') ?? '').split(',').map((e) => e.trim()).filter(Boolean)
  const proxies = Math.max(1, Number(process.env.PROXIES_CONFIAVEIS) || 1)
  return enderecos.at(-proxies) ?? enderecos[0] ?? '127.0.0.1'
}
