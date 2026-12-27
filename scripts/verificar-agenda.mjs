// Teste de integração pelas rotas HTTP reais e um PostgreSQL descartável.
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import pg from 'pg'

const base = new URL(process.env.BASE_URL ?? 'http://127.0.0.1:3000')
const database = new URL(process.env.DATABASE_URL ?? 'postgresql://invalido@invalid/invalid')
assert.ok(['127.0.0.1', 'localhost'].includes(base.hostname), 'Use somente servidor local')
assert.ok(['127.0.0.1', 'localhost'].includes(database.hostname) &&
  database.pathname === '/app_test', 'Use somente PostgreSQL descartável app_test')

const pool = new pg.Pool({ connectionString: database.href })
const cookies = new Map()
const marcador = 'Teste agenda ' + randomBytes(6).toString('hex')
const email = randomBytes(8).toString('hex') + '@example.invalid'
const password = randomBytes(18).toString('hex')
const ids = []
const bloqueios = []
let movelId
let adminId
let numeroIP = 0

async function chamar(metodo, caminho, corpo) {
  const headers = {}
  if (corpo !== undefined) headers['Content-Type'] = 'application/json'
  // As requisições simulam clientes distintos, sem depender do rate limit.
  if (metodo === 'POST' && caminho === '/api/agendamentos') {
    headers['X-Forwarded-For'] = '198.51.100.' + (++numeroIP)
  }
  if (cookies.size) headers.Cookie = [...cookies.values()].join('; ')
  const resposta = await fetch(new URL(caminho, base), {
    method: metodo, headers,
    body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
  })
  return { status: resposta.status, dados: await resposta.json().catch(() => null) }
}
function guardarCookies(resposta) {
  for (const item of resposta.headers.getSetCookie()) {
    const par = item.split(';')[0]
    cookies.set(par.slice(0, par.indexOf('=')), par)
  }
}
async function autenticar() {
  // Cria somente um administrador fictício no banco descartável.
  adminId = (await pool.query(
    'INSERT INTO admins (nome, email, senha_hash) VALUES ($1, $2, $3) RETURNING id',
    [marcador, email, await bcrypt.hash(password, 10)]
  )).rows[0].id
  const csrf = await fetch(new URL('/api/auth/csrf', base))
  guardarCookies(csrf)
  const { csrfToken } = await csrf.json()
  assert.ok(csrfToken)
  const login = await fetch(new URL('/api/auth/callback/credentials', base), {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: [...cookies.values()].join('; ') },
    body: new URLSearchParams({ csrfToken, email, password, callbackUrl: base.href }),
    redirect: 'manual',
  })
  guardarCookies(login)
  const sessao = await chamar('GET', '/api/auth/session')
  assert.equal(sessao.dados?.user?.email, email, 'O administrador de teste precisa ter sessão')
}

const quarta = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
while (quarta.getUTCDay() !== 3) quarta.setUTCDate(quarta.getUTCDate() + 1)
function dia(semanas) {
  const data = new Date(quarta)
  data.setUTCDate(data.getUTCDate() + semanas * 7)
  return data.toISOString().slice(0, 10)
}
// Um conserto reserva 60 minutos.
function pedido(dataServico, horaInicio = '08:30', extras = {}) {
  return {
    tipoServico: 'conserto', descricaoCustomizada: 'Serviço fictício de teste',
    dataServico, horaInicio, clienteNome: marcador,
    clienteTelefone: '(81) 99999-9999', clienteEmail: '',
    clienteCidade: 'recife', clienteEndereco: 'Rua de Teste, 100', ...extras,
  }
}
async function reservar(data, horario, extras) {
  const r = await chamar('POST', '/api/agendamentos', pedido(data, horario, extras))
  if (r.status === 200) ids.push(r.dados.agendamento.id)
  return r
}
async function status(id, status, admin = false) {
  return chamar('PATCH', '/api/' + (admin ? 'admin/' : '') + 'agendamentos/' + id, { status })
}
async function criar(data, horario, extras) {
  const r = await reservar(data, horario, extras)
  assert.equal(r.status, 200, JSON.stringify(r.dados))
  return r.dados.agendamento.id
}
async function horarios(data, servico = 'tipoServico=conserto') {
  const r = await chamar('GET', '/api/disponibilidade?data=' + data + '&' + servico)
  assert.equal(r.status, 200, JSON.stringify(r.dados))
  return r.dados
}
async function disponivel(data, horario = '08:30') {
  return (await horarios(data)).slotsDisponiveis.includes(horario)
}

try {
  await autenticar()
  const primeira = await criar(dia(0))
  assert.equal((await status(primeira, 'cancelado')).status, 200)
  assert.equal(await disponivel(dia(0)), true)
  const segunda = await criar(dia(0))
  for (const admin of [false, true]) {
    assert.equal((await status(primeira, 'confirmado', admin)).status, 409,
      'Não pode reativar por nenhuma das duas rotas')
  }
  assert.equal((await pool.query('SELECT status FROM agendamentos WHERE id = $1', [primeira])).rows[0].status,
    'cancelado')
  assert.equal((await status(segunda, 'cancelado', true)).status, 200)
  assert.equal((await status(primeira, 'confirmado')).status, 200)
  assert.equal(await disponivel(dia(0)), false)
  console.log('ok cancelamento libera e reativação respeita reservas nas duas rotas')

  const simultaneos = await Promise.all([reservar(dia(1)), reservar(dia(1))])
  assert.deepEqual(simultaneos.map(r => r.status).sort(), [200, 400])
  console.log('ok dois pedidos simultâneos: uma única reserva')

  const reativar = await criar(dia(2))
  assert.equal((await status(reativar, 'cancelado')).status, 200)
  const concorrentes = await Promise.all([reservar(dia(2)), status(reativar, 'pendente', true)])
  assert.equal(concorrentes.filter(r => r.status === 200).length, 1)
  assert.ok(concorrentes.every(r => [200, 400, 409].includes(r.status)))
  console.log('ok criação e reativação simultâneas: uma única reserva')

  const legado = await criar(dia(3))
  await pool.query('UPDATE agendamentos SET status = NULL WHERE id = $1', [legado])
  assert.equal(await disponivel(dia(3)), false)
  assert.equal((await reservar(dia(3))).status, 400)
  assert.equal((await reservar(dia(3), '09:30')).status, 400)
  assert.equal((await reservar(dia(3), '10:00')).status, 200)
  console.log('ok status nulo ocupa horário e intervalo entre reservas é preservado')

  const desativada = await criar(dia(4))
  assert.equal((await status(desativada, 'cancelado')).status, 200)
  bloqueios.push((await pool.query(
    'INSERT INTO bloqueios_agenda (data, dia_inteiro) VALUES ($1, true) RETURNING id', [dia(4)]
  )).rows[0].id)
  assert.equal((await status(desativada, 'confirmado')).status, 409)
  assert.equal((await reservar(dia(4))).status, 400)

  const bloqueada = await criar(dia(5))
  assert.equal((await status(bloqueada, 'cancelado')).status, 200)
  bloqueios.push((await pool.query(
    'INSERT INTO bloqueios_agenda (data, dia_inteiro, hora_inicio, hora_fim) VALUES ($1, false, $2, $3) RETURNING id',
    [dia(5), '09:45', '10:00']
  )).rows[0].id)
  assert.equal((await status(bloqueada, 'confirmado', true)).status, 409)
  console.log('ok bloqueios totais e parciais impedem reativação')

  const antiga = await criar(dia(6), '07:30')
  assert.equal((await status(antiga, 'cancelado')).status, 200)
  for (const horario of ['09:00', '10:30', '12:00', '13:30']) await criar(dia(6), horario)
  const ultimas = await Promise.all([reservar(dia(6), '07:30'), reservar(dia(6), '15:00')])
  assert.deepEqual(ultimas.map(r => r.status).sort(), [200, 400])
  assert.equal((await status(antiga, 'confirmado')).status, 409)
  console.log('ok capacidade diária é preservada com pedidos concorrentes e reativação')

  movelId = (await pool.query(
    `INSERT INTO moveis (nome, slug, categoria, tempo_montagem_min, tempo_desmontagem_min, preco_montagem_de)
     VALUES ($1, $2, 'quarto', 120, 45, 150) RETURNING id`, [marcador, email.split('@')[0]]
  )).rows[0].id
  // O navegador manda uma duração falsa e o servidor precisa ignorar
  const montagem = await reservar(dia(7), '08:30', { tipoServico: 'montagem', movelId, duracaoMin: 1 })
  assert.equal(montagem.status, 200, JSON.stringify(montagem.dados))
  assert.equal(montagem.dados.agendamento.duracaoMin, 120)
  assert.equal(montagem.dados.agendamento.movelId, movelId)
  // Das 8h30 às 10h30, mais 30 minutos de intervalo
  assert.equal((await reservar(dia(7), '10:30')).status, 400)
  const aposMontagem = await horarios(dia(7), 'tipoServico=montagem_desmontagem&movelId=' + movelId)
  assert.equal(aposMontagem.duracaoMin, 165)
  assert.equal(aposMontagem.slotsDisponiveis[0], '11:30')
  // 13h30 + 2h45 de serviço + 30 minutos de intervalo ainda termina antes das 17h30
  assert.equal(aposMontagem.slotsDisponiveis.at(-1), '13:30', 'O serviço inteiro precisa caber no expediente')
  console.log('ok a duração sai do cadastro e o serviço inteiro cabe no dia')

  const domingo = new Date(dia(7) + 'T00:00:00Z')
  domingo.setUTCDate(domingo.getUTCDate() + 4)
  const noDomingo = await reservar(domingo.toISOString().slice(0, 10), '09:00')
  assert.equal(noDomingo.status, 200, JSON.stringify(noDomingo.dados))
  assert.equal(Number(noDomingo.dados.agendamento.taxaDomingo), 20)
  assert.equal(Number(montagem.dados.agendamento.taxaDomingo), 0)
  console.log('ok a taxa de domingo fica guardada no pedido')

  for (const dias of [-1, 91, 3650]) {
    const longe = new Date(Date.now() + dias * 86_400_000).toISOString().slice(0, 10)
    assert.equal((await reservar(longe)).status, 400)
    assert.equal((await chamar('GET', '/api/disponibilidade?tipoServico=conserto&data=' + longe)).status, 400)
  }
  assert.equal((await reservar(dia(8), '08:30', { descricaoCustomizada: '' })).status, 400)
  assert.equal((await reservar(dia(8), '08:30', { tipoServico: 'montagem', movelId: 999999999 })).status, 400)
  console.log('ok recusa data fora do prazo, pedido sem descrição e móvel que não existe')

  // Login: limite por rede, sem confiar no começo do cabeçalho, e sessão que cai com a conta
  let tentativa = 0
  const entrar = async (senha, rede) => {
    const { csrfToken } = await (await fetch(new URL('/api/auth/csrf', base), {
      headers: { Cookie: [...cookies.values()].join('; ') },
    })).json()
    const r = await fetch(new URL('/api/auth/callback/credentials', base), {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'X-Forwarded-For': `10.0.0.${++tentativa}, ${rede}`,
        Cookie: [...cookies.values()].join('; '),
      },
      body: new URLSearchParams({ csrfToken, email: email.toUpperCase(), password: senha, callbackUrl: base.href }),
    })
    return new URL(r.headers.get('location'), base).searchParams.get('code') ?? 'entrou'
  }
  for (let i = 0; i < 5; i++) assert.equal(await entrar('senha-errada', '203.0.113.1'), 'credentials')
  assert.equal(await entrar(password, '203.0.113.1'), 'muitas-tentativas')
  assert.equal(await entrar(password, '203.0.113.2'), 'entrou')
  console.log('ok login limitado por rede e e-mail aceito em maiúsculas')

  assert.equal((await chamar('GET', '/api/agendamentos')).status, 200)
  await pool.query('UPDATE admins SET ativo = false WHERE id = $1', [adminId])
  assert.equal((await chamar('GET', '/api/agendamentos')).status, 401)
  console.log('ok conta desativada perde a sessão na hora')
} finally {
  // Marcador exclusivo também cobre um pedido gravado cuja resposta tenha falhado.
  await pool.query('DELETE FROM agendamentos WHERE cliente_nome = $1', [marcador])
  if (bloqueios.length) await pool.query('DELETE FROM bloqueios_agenda WHERE id = ANY($1::int[])', [bloqueios])
  if (movelId) await pool.query('DELETE FROM moveis WHERE id = $1', [movelId])
  if (adminId) await pool.query('DELETE FROM admins WHERE id = $1', [adminId])
  await pool.end()
}
