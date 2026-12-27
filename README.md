# JC Montagem — Site Oficial

Site profissional para a **JC Montagem**, empresa de montagem e desmontagem de móveis em Pernambuco.

## Stack Técnica

| Tecnologia   | Versão          | Uso                 |
| ------------ | --------------- | ------------------- |
| Next.js      | 16 (App Router) | Framework principal |
| TypeScript   | 5               | Tipagem estática    |
| Tailwind CSS | 3               | Estilização         |
| Drizzle ORM  | latest          | ORM para PostgreSQL |
| PostgreSQL   | 16              | Banco de dados      |
| NextAuth.js  | v5              | Autenticação admin  |
| Zod          | latest          | Validação de dados  |

## Configuração Inicial

Se você só quer ver o site funcionando, siga **Rodar com Docker**, mais abaixo. Os passos daqui são para mexer no código.

### 1. Instalar dependências

Use o Node.js 24, indicado em `.nvmrc`.

```bash
npm ci
```

### 2. Configurar variáveis de ambiente

```bash
cp .env.example .env.local
# Edite .env.local: tire o # de DATABASE_URL e preencha NEXTAUTH_SECRET
```

### 3. Configurar banco de dados PostgreSQL

```bash
# Crie o banco de dados
createdb jcmontagem

# Crie as tabelas
npm run db:migrate

# Crie o administrador e os móveis de exemplo
read -p 'E-mail do administrador: ' SEED_ADMIN_EMAIL
read -sp 'Senha (10 caracteres ou mais): ' SEED_ADMIN_PASSWORD
export SEED_ADMIN_EMAIL SEED_ADMIN_PASSWORD
npm run db:seed
```

Depois de mudar `src/lib/db/schema.ts`, rode `npm run db:generate` e guarde no commit a migração criada em `drizzle/migrations`. Um banco antigo, criado com `db:push`, já tem as tabelas e não aceita a primeira migração: comece com um banco novo.

### 4. Iniciar em desenvolvimento

```bash
npm run dev
```

## Painel Administrativo

URL: http://localhost:3000/admin/login

Entre com o e-mail e a senha que você escolheu ao criar o administrador. Use uma senha forte e não a guarde no repositório.

## Rodar com Docker

Só precisa do Docker; Node e PostgreSQL ficam dentro dos contêineres.

```bash
# 1. Crie o arquivo de configuração e preencha POSTGRES_PASSWORD e NEXTAUTH_SECRET
cp .env.example .env

# 2. Suba o site e o banco
docker compose up -d --build --wait

# 3. Crie as tabelas
docker compose exec app node banco/migrate.cjs

# 4. Crie o administrador e os móveis de exemplo
read -p 'E-mail do administrador: ' SEED_ADMIN_EMAIL
read -sp 'Senha (10 caracteres ou mais): ' SEED_ADMIN_PASSWORD
export SEED_ADMIN_EMAIL SEED_ADMIN_PASSWORD
docker compose exec -e SEED_ADMIN_EMAIL -e SEED_ADMIN_PASSWORD app node banco/seed.cjs
```

Abra http://localhost:3000 e o painel em http://localhost:3000/admin/login. O banco só é visto pelo site: a porta dele não fica aberta no computador.

## Scripts

| Script                | Descrição                   |
| --------------------- | --------------------------- |
| `npm run dev`         | Servidor de desenvolvimento |
| `npm run build`       | Build de produção           |
| `npm run lint`        | Verificar o código          |
| `npm run typecheck`   | Verificar os tipos          |
| `npm test`            | Testes automatizados        |
| `npm run test:api`    | Testar a API em banco local |
| `npm run db:generate` | Gerar migrations            |
| `npm run db:migrate`  | Executar migrations         |
| `npm run db:seed`     | Popular banco               |
| `npm run db:studio`   | Drizzle Studio              |

## Regras da agenda

Ficam em `src/lib/constants.ts`, no bloco `AGENDAMENTO`: antecedência mínima (2 horas), até quantos dias à frente dá para agendar (90), pedidos por dia, intervalo entre serviços e o tempo reservado quando o móvel não está na lista. O tempo dos móveis e serviços cadastrados é editado no painel. Tudo segue o relógio do Recife.

## Testes

`npm test` não precisa de banco. Ele cobre datas, telefones, agenda, duração e preço do pedido, formulário, limite de tentativas e o bloqueio das rotas administrativas para visitantes.

`npm run test:api` cria agendamentos e avaliações fictícias. Use um PostgreSQL descartável, crie as tabelas com `npm run db:migrate` e inicie o site antes de rodar. O comando recusa endereços que não sejam locais.

O GitHub Actions executa esses testes, compila o site, segue os passos do Docker até entrar no painel e confere o peso das fotos a cada PR.

---

Desenvolvido para JC Montagem — 2025

## Estado da revisão

Este repositório é uma importação do snapshot local, não uma validação de produção.

- Confirme avaliações e estatísticas estáticas antes de colocar o site no ar; o portfólio ainda usa placeholders.
- A página de montadores foi testada sem PostgreSQL e usa fallback para fotos. Teste a integração com o banco e os fluxos dependentes dele em um ambiente configurado.
- Revise as credenciais existentes e a configuração de produção antes do deploy.
