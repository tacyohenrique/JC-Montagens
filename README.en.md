# JC Montagem — Official website

[Português](README.md) · **English**

Business website for JC Montagem, a furniture assembly and disassembly company in Pernambuco, Brazil.

## Stack

Next.js 16 with App Router, TypeScript 5, Tailwind CSS 3, Drizzle ORM, PostgreSQL 16, NextAuth.js v5 for admin authentication and Zod for validation.

## Setup

### Install dependencies

Use Node.js 24 as specified in `.nvmrc`.

```bash
npm install
```

### Configure environment variables

```bash
cp .env.example .env.local
# Edite .env.local com suas configurações
```

### Configure PostgreSQL

```bash
# Crie o banco de dados
createdb jcmontagem

# Gere as migrations
npm run db:generate

# Execute as migrations
npm run db:migrate

# Defina SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD no ambiente antes de popular os dados iniciais
npm run db:seed
```

### Start development

```bash
npm run dev
```

## Administration

Open http://localhost:3000/admin/login. The seed uses `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`. Use a strong password and keep it outside the repository.

## Docker deployment

```bash
cp .env.example .env.production
docker-compose up -d
docker-compose exec app npm run db:migrate
docker-compose exec -e SEED_ADMIN_EMAIL="$SEED_ADMIN_EMAIL" -e SEED_ADMIN_PASSWORD="$SEED_ADMIN_PASSWORD" app npm run db:seed
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run lint` | Lint code |
| `npm run typecheck` | Check types |
| `npm test` | Automated tests |
| `npm run test:api` | Local database API tests |
| `npm run db:generate` | Generate migrations |
| `npm run db:migrate` | Apply migrations |
| `npm run db:seed` | Seed database |
| `npm run db:studio` | Drizzle Studio |

## Tests

`npm test` covers dates, phone numbers, scheduling, forms and access controls without a database. `npm run test:api` creates fictional bookings and reviews. Use disposable PostgreSQL, create tables with `npm run db:push` and start the site first. The script rejects non-local addresses.

GitHub Actions runs tests, builds the site, starts the Docker image and checks photo sizes on every PR.

## Review status

Developed for JC Montagem in 2025. This repository imports a local snapshot. Before deployment, confirm reviews and static figures, replace placeholder portfolio content, check credentials and verify production configuration. The assembler page was tested without PostgreSQL and uses fallback images. Test database-dependent flows in a configured environment.

[Public Trello board](https://trello.com/b/5q8ZUHd2)
