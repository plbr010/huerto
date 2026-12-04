# Green Diet — mini app do assinante (MVP)

App pós-pagamento de alimentação à base de plantas, movimento e hábitos, em **en-US** e **es-ES**.
O parceiro cuida de anúncios, landing, quiz, checkout e cobrança; este app recebe os eventos
assinados do funil, decide o acesso no servidor e entrega o plano semanal.

- **Stack:** Next.js 16 (App Router), TypeScript, Tailwind v4, Postgres (Supabase em produção; PGlite embutido em dev e testes), zod.
- **Catálogo do MVP:** 153 receitas (82 jantares, 72 deles veganos, 26 desses em até 20 min) e 108 exercícios, todos com ilustração original, todos publicados, bilíngues e válidos (`npm run content:validate`).
- **Sem deploy:** o repositório não está ligado a nenhuma hospedagem. Nada aqui envia e-mails, notificações ou eventos para fora.

## Para quem vai continuar (ligar checkout e banco de produção)

O app roda inteiro no seu PC sem nenhuma conta: o banco vem embutido (PGlite) e se monta sozinho
na primeira execução, com as 153 receitas e os 108 exercícios. Para ir ao ar faltam três coisas:

1. **Banco de produção (Supabase).** Crie um projeto (o plano Free do Supabase serve para começar),
   copie a connection string do *pooler* (porta 6543) para `DATABASE_URL` no `.env.local` e rode
   `npm run db:migrate` e `npm run db:import`. `npm run db:counts` deve mostrar 153 e 108.
2. **Checkout.** O checkout avisa o app pelo endpoint `POST /api/integration/events`, com o corpo
   assinado em HMAC-SHA256 no cabeçalho `x-green-diet-signature`. O formato dos eventos, os
   estados de acesso e exemplos estão em [`docs/integration-contract.md`](docs/integration-contract.md).
   Gere o segredo com `openssl rand -hex 32` e coloque o mesmo valor em `FUNNEL_SIGNING_SECRET`
   aqui e na plataforma de checkout (ou num pequeno webhook que traduza os eventos dela).
   O acesso só é liberado por esse evento assinado, nunca pelo navegador.
3. **Hospedagem.** Qualquer host de Next.js (por exemplo Vercel). Configure lá as variáveis de
   produção listadas em [Variáveis de ambiente](#variáveis-de-ambiente), com `DEMO_MODE=false`.

Nunca suba `.env.local` para o GitHub (o `.gitignore` já bloqueia).

## Rodar localmente

Requisitos: Node 20+ e npm.

```bash
npm install
cp .env.example .env.local     # depois ajuste DEMO_MODE=true para a demo
npm run dev                    # http://localhost:3000
```

Sem `DATABASE_URL`, o app usa PGlite em `./.data/pglite`. Na primeira execução ele aplica a
migração e importa o catálogo sozinho. Para usar Postgres/Supabase, preencha `DATABASE_URL`
e rode os comandos abaixo.

| Comando | O que faz |
|---|---|
| `npm run db:migrate` | Aplica `supabase/migrations/*.sql` (idempotente) |
| `npm run db:import` | Importa o catálogo validado de `content/` (idempotente: só insere ou atualiza o que mudou) |
| `npm run db:counts` | Conta receitas e exercícios **publicados** no banco |
| `npm run content:validate` | Valida o catálogo e grava `content/reports/validation.json` |
| `npm run content:generate` | Gera novos lotes até as metas; `-- --force` regenera tudo (determinístico, ids estáveis) |
| `npm run typecheck` / `npm run lint` / `npm test` | Tipos, lint e testes (vitest, banco em memória) |
| `npm run assistant:cost` | Estimativa de custo do assistente (`-- --live` mede com a API real) |
| `npm run build` | Build de produção |

## Demo local (funil simulado)

Com `DEMO_MODE=true` em `.env.local` (a demo **nunca** funciona com `NODE_ENV=production`):

1. Abra `http://localhost:3000/demo`.
2. Escolha uma persona fictícia:
   - **Ana**: es-ES, métrico, vegana, sem glúten.
   - **Sam**: en-US, unidades dos EUA, vegetariano, sem amendoim e oleaginosas.
   - **Lucía**: es-ES com unidades dos EUA, “mostly plants”, sem cogumelos, 4 pessoas.
3. Clique em **Quiz + payment approved → open app**, depois em **Abrir mi plan / Open my plan**.
   Você cai no onboarding e depois na tela Hoje.
4. Em **Send individual events** dá para mandar `access.pending`, `granted`, `renewed`,
   `expired`, um evento atrasado (fica `stale`) e reenviar o último (fica `duplicate`).
5. O **demo clock** (+7 dias) mostra a semana seguinte, o repasso semanal e a expiração.

Cada botão envia um evento assinado com HMAC para o **mesmo endpoint** que o parceiro usa
(`/api/integration/events`). Quem decide o acesso é sempre o servidor.

## Variáveis de ambiente

Veja [`.env.example`](.env.example). Todas são lidas só no servidor (nenhuma é `NEXT_PUBLIC_`).
Em produção são obrigatórias: `FUNNEL_SIGNING_SECRET`, `APP_URL`, `ANALYTICS_SALT` e
`DATABASE_URL`. `ANTHROPIC_API_KEY` é opcional; sem ela o assistente roda em **modo simulado**,
identificado como tal na tela.

## Estrutura

```
content/            catálogo: fontes do gerador, lotes JSON, validador, relatórios, guias
  recipes/          2 lotes de receitas (JSON)        → PROVENANCE.md explica a origem
  exercises/        2 lotes de exercícios (JSON)
supabase/migrations SQL com RLS por assinante
src/proxy.ts        portão otimista + cabeçalhos de segurança (CSP, frame, referrer)
src/lib/engine/     motor determinístico: plano, trocas, inferências, movimento, lista de compras
src/lib/server/     banco, integração, sessões, analytics, assistente
src/app/(app)/      telas do assinante
src/app/api/        integração do parceiro e exportação de dados
src/app/demo/       simulador do funil (só em DEMO_MODE)
tests/              motor, integração e assistente
```

## Telas

**Hoje**, **Semana** (regenerar mantendo feitas, fixadas e dias passados), **Trocar** (com
desfazer), **Explorar** (busca e filtros, sempre com os filtros rígidos), **Receita** (porções,
unidades, alérgenos, substituições seguras, nota, ocultar, favoritar), **Modo cozinha** (passo a
passo, timer, tela acesa), **Lista de compras** (por corredor, despensa à parte), **Moverse**
(sessões da semana, sessões suaves, biblioteca, timer guiado), **Progresso** (registro privado),
**Guias e desafios**, **Repasso semanal**, **Assistente**, **Preferências e conta** (inferências
corrigíveis, receitas ocultas, exportar dados, sair, excluir conta, link da assinatura).

## Segurança e privacidade

- O acesso é decidido no servidor a cada página e ação (`requireActive`). O navegador nunca prova pagamento.
- Eventos do parceiro exigem assinatura HMAC com janela de 5 minutos e são idempotentes por `event_id`. Eventos fora de ordem não sobrescrevem um estado mais novo.
- Links de acesso: uso único, 15 minutos, guardados como hash. O GET só mostra uma confirmação; quem consome o token é o POST, então scanners de e-mail não queimam o link.
- Sessão em cookie HttpOnly e SameSite=Lax; o token é guardado como hash.
- RLS em todas as tabelas do assinante (`subscriber_id = auth.uid()`). O app abre cada transação com o papel `authenticated` e o `sub` do assinante. O `subscriber_id` nunca vem do cliente.
- Analytics só aceita nomes de evento e propriedades de uma lista fechada, com id pseudônimo (HMAC). Peso, alergias, notas e texto do chat nunca entram. Veja [docs/analytics.md](docs/analytics.md).
- Exportar e excluir conta ficam em Preferências; exportar continua disponível depois que o acesso expira.

## Documentação

- [docs/integration-contract.md](docs/integration-contract.md): contrato para o parceiro do funil (en).
- [docs/analytics.md](docs/analytics.md): eventos e o que nunca é coletado.
- [docs/assistant-cost.md](docs/assistant-cost.md): estimativa de custo do assistente em en/es.
- [content/PROVENANCE.md](content/PROVENANCE.md): de onde vem o catálogo e o que foi revisado.

## Limitações conhecidas

- O dia vira à meia-noite UTC para plano e semana; os lembretes usam o relógio do aparelho.
- Vegano + jantar em até 20 minutos tem só 6 receitas; o motor deixa a vaga vazia em vez de relaxar um filtro.
- As receitas passaram por validação automática completa, mas **nenhuma revisão humana** (veja PROVENANCE).
- As imagens são ilustrações SVG geradas; não há fotos.
- Alguns títulos em inglês usam o ingrediente no singular (“with Green Bean”).
- O custo do assistente é uma **estimativa**: não havia chave da API neste ambiente para medir.
