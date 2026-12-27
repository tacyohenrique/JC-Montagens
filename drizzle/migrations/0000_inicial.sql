CREATE TYPE "public"."categoria_movel" AS ENUM('quarto', 'sala', 'cozinha', 'escritorio', 'banheiro', 'area_varanda', 'infantil', 'outro');--> statement-breakpoint
CREATE TYPE "public"."status_agendamento" AS ENUM('pendente', 'confirmado', 'em_andamento', 'concluido', 'cancelado');--> statement-breakpoint
CREATE TYPE "public"."tipo_servico" AS ENUM('montagem', 'desmontagem', 'montagem_desmontagem', 'conserto', 'regulagem', 'instalacao', 'outro');--> statement-breakpoint
CREATE TABLE "admins" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" varchar(100) NOT NULL,
	"email" varchar(150) NOT NULL,
	"senha_hash" text NOT NULL,
	"ativo" boolean DEFAULT true,
	"criado_em" timestamp DEFAULT now(),
	CONSTRAINT "admins_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "agendamentos" (
	"id" serial PRIMARY KEY NOT NULL,
	"cliente_nome" varchar(150) NOT NULL,
	"cliente_telefone" varchar(20) NOT NULL,
	"cliente_email" varchar(150),
	"cliente_cidade" varchar(100) NOT NULL,
	"cliente_endereco" text,
	"movel_id" integer,
	"servico_id" integer,
	"tipo_servico" "tipo_servico" NOT NULL,
	"descricao_customizada" text,
	"data_servico" date NOT NULL,
	"hora_inicio" time NOT NULL,
	"hora_fim" time NOT NULL,
	"duracao_min" integer NOT NULL,
	"valor_combinado" numeric(10, 2),
	"taxa_domingo" numeric(10, 2) DEFAULT '0',
	"status" "status_agendamento" DEFAULT 'pendente',
	"observacoes" text,
	"origem" varchar(20) DEFAULT 'site',
	"criado_em" timestamp DEFAULT now(),
	"atualizado_em" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "avaliacoes" (
	"id" serial PRIMARY KEY NOT NULL,
	"autor_nome" varchar(150) NOT NULL,
	"nota" integer NOT NULL,
	"texto" text,
	"data" date,
	"fonte" varchar(20) DEFAULT 'google',
	"foto_autor_url" text,
	"aprovada" boolean DEFAULT true,
	"destaque" boolean DEFAULT false,
	"criado_em" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "blog_posts" (
	"id" serial PRIMARY KEY NOT NULL,
	"titulo" varchar(300) NOT NULL,
	"slug" varchar(320) NOT NULL,
	"resumo" text,
	"conteudo" text NOT NULL,
	"foto_capa_url" text,
	"autor_nome" varchar(100) DEFAULT 'JC Montagem',
	"palavras_chave" text,
	"publicado" boolean DEFAULT false,
	"publicado_em" timestamp,
	"criado_em" timestamp DEFAULT now(),
	"atualizado_em" timestamp DEFAULT now(),
	CONSTRAINT "blog_posts_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "bloqueios_agenda" (
	"id" serial PRIMARY KEY NOT NULL,
	"data" date NOT NULL,
	"dia_inteiro" boolean DEFAULT false,
	"hora_inicio" time,
	"hora_fim" time,
	"motivo" varchar(200),
	"criado_por" integer,
	"criado_em" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "configuracoes" (
	"id" serial PRIMARY KEY NOT NULL,
	"chave" varchar(100) NOT NULL,
	"valor" text,
	"descricao" text,
	"atualizado_em" timestamp DEFAULT now(),
	CONSTRAINT "configuracoes_chave_unique" UNIQUE("chave")
);
--> statement-breakpoint
CREATE TABLE "contatos" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" varchar(150) NOT NULL,
	"telefone" varchar(20) NOT NULL,
	"email" varchar(150),
	"mensagem" text,
	"lido" boolean DEFAULT false,
	"criado_em" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "moveis" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" varchar(200) NOT NULL,
	"slug" varchar(220) NOT NULL,
	"categoria" "categoria_movel" NOT NULL,
	"descricao" text,
	"marca_fabricante" varchar(100),
	"altura_estimada_cm" integer,
	"largura_estimada_cm" integer,
	"profundidade_estimada_cm" integer,
	"tempo_montagem_min" integer NOT NULL,
	"preco_montagem_de" numeric(10, 2) NOT NULL,
	"preco_montagem_ate" numeric(10, 2),
	"tempo_desmontagem_min" integer,
	"preco_desmontagem_de" numeric(10, 2),
	"preco_desmontagem_ate" numeric(10, 2),
	"ativo" boolean DEFAULT true,
	"destaque" boolean DEFAULT false,
	"observacoes" text,
	"foto_url" text,
	"criado_em" timestamp DEFAULT now(),
	"atualizado_em" timestamp DEFAULT now(),
	CONSTRAINT "moveis_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "portfolio" (
	"id" serial PRIMARY KEY NOT NULL,
	"titulo" varchar(200) NOT NULL,
	"slug" varchar(220) NOT NULL,
	"descricao" text,
	"categoria" "categoria_movel",
	"cliente_cidade" varchar(100),
	"data_servico" date,
	"fotos" jsonb DEFAULT '[]'::jsonb,
	"foto_destaque" text,
	"ativo" boolean DEFAULT true,
	"destaque" boolean DEFAULT false,
	"criado_em" timestamp DEFAULT now(),
	CONSTRAINT "portfolio_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "servicos" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" varchar(200) NOT NULL,
	"slug" varchar(220) NOT NULL,
	"descricao" text,
	"descricao_longa" text,
	"tipo" "tipo_servico" NOT NULL,
	"tempo_estimado_min" integer,
	"preco_de" numeric(10, 2),
	"preco_ate" numeric(10, 2),
	"incl_deslocamento" boolean DEFAULT false,
	"ativo" boolean DEFAULT true,
	"destaque" boolean DEFAULT false,
	"icon_url" text,
	"palavras_chave" text,
	"criado_em" timestamp DEFAULT now(),
	"atualizado_em" timestamp DEFAULT now(),
	CONSTRAINT "servicos_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "agendamentos" ADD CONSTRAINT "agendamentos_movel_id_moveis_id_fk" FOREIGN KEY ("movel_id") REFERENCES "public"."moveis"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agendamentos" ADD CONSTRAINT "agendamentos_servico_id_servicos_id_fk" FOREIGN KEY ("servico_id") REFERENCES "public"."servicos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bloqueios_agenda" ADD CONSTRAINT "bloqueios_agenda_criado_por_admins_id_fk" FOREIGN KEY ("criado_por") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;