# Jubstattoo

Site público e área administrativa de agenda da tatuadora **Julia Camillo** (@jubstattoo).

- Landing page (`/`): quem sou eu, trabalhos (lightbox), cuidados pós-tattoo, botão de WhatsApp.
- Login (`/login`) e agenda (`/agenda`): calendário mensal, semanal e diário, com agendamentos.

Stack: Vue 3 + Vite + TypeScript estrito + Vue Router + Pinia + Tailwind CSS 4 + FullCalendar; funções serverless em `/api` (Vercel); PostgreSQL no Neon.

## Requisitos

- Node.js 22 LTS
- Conta na Vercel (deploy) e no Neon (banco)

## 1. Criar o banco no Neon

1. Crie um projeto no Neon (região `sa-east-1` ou a mais próxima).
2. Copie a connection string com `sslmode=require`.
3. A extensão `btree_gist` é criada pela migração; o usuário precisa ter permissão para `create extension`.

## 2. Configurar o ambiente local

```bash
cp .env.example .env.local
```

Preencha em `.env.local`:

| Variável | O que é |
| --- | --- |
| `DATABASE_URL` | Connection string do Neon (`sslmode=require`). |
| `JWT_SECRET` | Pelo menos 32 bytes aleatórios. Gere com `openssl rand -base64 48`. |
| `ADMIN_EMAIL` | E-mail do admin inicial. |
| `ADMIN_PASSWORD` | Senha do admin (mínimo 12 caracteres). |
| `VITE_WHATSAPP_NUMBER` | Número com DDI e DDD, só dígitos (`5511952899397`). |

`.env.local` está no `.gitignore`. Nunca commite segredos.

## 3. Instalar, migrar e criar o admin

```bash
npm install
npm run migrate        # cria as tabelas (users, appointments, login_attempts)
npm run create-admin   # lê ADMIN_EMAIL e ADMIN_PASSWORD e grava o hash bcrypt (custo 12)
```

Não existe cadastro público. Para trocar a senha do admin, ajuste `ADMIN_PASSWORD` e rode `npm run create-admin` de novo (ele atualiza o hash).

## 4. Rodar localmente

```bash
npx vercel dev
```

Use `vercel dev` (e não `npm run dev`) para que as funções em `/api` sejam servidas. O `npm run dev` só sobe o frontend: a agenda e o login não funcionam nele, porque as chamadas `/api` não são atendidas.

Para rodar `vercel dev` pela primeira vez, faça `vercel link` e conecte o projeto à sua conta.

## 5. Configurar as variáveis na Vercel

No painel do projeto, em **Settings > Environment Variables**, adicione `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (se for usar `create-admin` contra o banco de produção) e `VITE_WHATSAPP_NUMBER`. Marque os segredos como **Sensitive**.

`VITE_*` é público (vai para o bundle). Não coloque segredo nessas variáveis.

## 6. Deploy

```bash
npx vercel --prod
```

Ou conecte o repositório na Vercel para deploy automático a cada push na `main`.

## 7. Adicionar imagens

- Retrato: `public/images/about.jpg` (proporção 4:5, recomendado 1200x1500).
- Trabalhos: `public/images/works/01.jpg` até `09.jpg`. Para adicionar mais, coloque o arquivo e inclua um item em `works` em `src/content.ts`.

Enquanto a imagem não existir, a landing mostra um bloco de fallback.

## 8. Ornamentos botânicos

As ilustrações ficam num único componente: `src/components/botanical/Ornaments.vue`. Cada peça é um `name` (`rosa`, `margarida`, `anemona`, `ramo-a`, `ramo-b`, `ramo-c`, `divisor-a`, `divisor-b`, `moldura`, `folha`), com props `size` e `rotate`.

Esses desenhos foram gerados por código, a partir da direção de arte do guia de identidade. Eles são um ponto de partida: refine as curvas ou substitua pelas ilustrações da artista sem mexer nas páginas.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Vite (somente frontend). |
| `npx vercel dev` | Frontend e `/api` juntos. Use este para testar a agenda. |
| `npm run build` | Typecheck do app e build de produção. |
| `npm run typecheck` | Typecheck do app e da API. |
| `npm run lint` | ESLint (regras estritas). |
| `npm test` | Vitest: schemas, conflito de horário, fuso e rate limit. |
| `npm run migrate` | Aplica as migrações em `db/migrations/`. |
| `npm run create-admin` | Cria ou atualiza o admin a partir do ambiente. |

## Decisões tomadas

- **Fuso**: tudo é armazenado em UTC (`timestamptz`) e exibido em `America/Sao_Paulo`. São Paulo é UTC-03:00 fixo desde 2019; se o horário de verão voltar, ajuste `SP_OFFSET_HOURS` em `src/lib/tz.ts`.
- **Conflito**: validado no servidor e no banco. A constraint `exclude using gist` garante a regra mesmo em concorrência. Contíguos (14h-16h e 16h-18h) não conflitam.
- **Rate limit de login**: 5 falhas por IP em 15 min, contadas em `login_attempts`. Usuário inexistente gasta o mesmo tempo de bcrypt (hash dummy) para não revelar e-mails cadastrados.
- **Sessão**: JWT HS256 em cookie `HttpOnly; Secure; SameSite=Strict`, 7 dias. O guard do Vue Router é só UX; a proteção real é a checagem do cookie em toda rota `/api/appointments`.
- **CSRF**: `SameSite=Strict` mais verificação do header `Origin` em rotas que alteram dados.
- **Textos**: a lista de cuidados pós-tattoo está exatamente como a artista enviou.

## Placeholders pendentes

- Frase do hero (`SITE.heroPhrase` em `src/content.ts`).
- Bio (`ABOUT.bio` em `src/content.ts`).
- Retrato e fotos de trabalhos (ainda não enviados).
- Ilustrações SVG a refinar pela artista (ver seção 8).

## Limitações conhecidas

- O driver `@neondatabase/serverless` usa HTTP e não conecta a um Postgres local sem TLS. Para testar a API contra o banco, use uma `DATABASE_URL` do Neon.
- Sem `vercel link`, `vercel dev` não sobe. A agenda e o login exigem essa etapa.
