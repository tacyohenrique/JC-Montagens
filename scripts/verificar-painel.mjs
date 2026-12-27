// Entra no painel pela tela de login real, como faria uma pessoa, e confere que ele abre.
// Uso: BASE_URL=http://127.0.0.1:3000 SEED_ADMIN_EMAIL=... SEED_ADMIN_PASSWORD=... node scripts/verificar-painel.mjs
import assert from 'node:assert/strict'

const base = new URL(process.env.BASE_URL ?? 'http://127.0.0.1:3000')
assert.ok(['127.0.0.1', 'localhost'].includes(base.hostname), 'Use somente servidor local')
const { SEED_ADMIN_EMAIL: email, SEED_ADMIN_PASSWORD: password } = process.env
assert.ok(email && password, 'Defina SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD')

const cookies = new Map()
async function pedir(caminho, opcoes = {}) {
  const resposta = await fetch(new URL(caminho, base), {
    redirect: 'manual',
    ...opcoes,
    headers: { ...opcoes.headers, Cookie: [...cookies.values()].join('; ') },
  })
  for (const item of resposta.headers.getSetCookie()) {
    const par = item.split(';')[0]
    cookies.set(par.slice(0, par.indexOf('=')), par)
  }
  return resposta
}

const visitante = await pedir('/admin')
assert.equal(visitante.status, 307, 'Sem sessão, o painel precisa mandar para o login')

const { csrfToken } = await (await pedir('/api/auth/csrf')).json()
await pedir('/api/auth/callback/credentials', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  // A letra maiúscula confere que o e-mail é aceito de qualquer jeito
  body: new URLSearchParams({ csrfToken, email: email.toUpperCase(), password, callbackUrl: base.href }),
})
const painel = await pedir('/admin')
assert.equal(painel.status, 200, 'O painel precisa abrir depois do login')
assert.match(await painel.text(), /JC Montagem/)
const configuracoes = await pedir('/api/admin/configuracoes')
assert.equal(configuracoes.status, 200, 'A API do painel precisa aceitar a sessão')
console.log('ok  login pelo painel e acesso à API administrativa')
