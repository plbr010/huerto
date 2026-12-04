# Custo do assistente: estimativa

> **Isto é uma estimativa, não uma medição.** Este ambiente não tinha `ANTHROPIC_API_KEY`, então
> nenhuma chamada real foi feita. Com a chave, `npm run assistant:cost -- --live` envia as mesmas
> conversas ao modelo e usa a contagem de tokens que a API devolve.

## Configuração medida

- Modelo: **`claude-haiku-5-5`**, o Haiku mais barato com suporte a ferramentas: **US$ 0,10 por milhão de tokens de entrada e US$ 0,50 por milhão de saída**.
- Sem raciocínio estendido (`thinking: disabled`), `effort: low`, `max_tokens` 700, até 5 rodadas de ferramenta por mensagem.
- Contexto enxuto: prompt de sistema curto, 8 ferramentas, histórico cortado em 8 mensagens / 4.000 caracteres, mensagem do usuário limitada a 600 caracteres. Os resultados das ferramentas são compactos (ids, títulos, minutos).

## Como a estimativa foi feita

`scripts/assistant-cost.ts` roda as conversas abaixo contra um banco em memória com assinantes
fictícios. Cada conversa passa pelas **ferramentas reais**: as respostas são simuladas, mas os
dados das ferramentas são os de verdade. O script dimensiona cada requisição que o servidor
mandaria: sistema + definições de ferramentas + histórico + chamadas e resultados das ferramentas.

Premissas conservadoras:
- 3,0 caracteres por token em inglês, 2,6 em espanhol e 2,4 em JSON.
- 350 tokens de overhead de ferramentas por requisição.
- Uma requisição por chamada de ferramenta, sem paralelizar.
- Respostas finais de no mínimo 450 caracteres.

## Resultado (4 de dezembro de 2026)

| Idioma | Conversa | Requisições | Tokens de entrada | Tokens de saída | Custo |
|---|---|---:|---:|---:|---:|
| en | Something quicker for dinner tonight? | 4 | 10,530 | 324 | $0.00121 |
| en | What can I cook with chickpeas? | 4 | 10,009 | 336 | $0.00117 |
| en | Is today's workout OK for sore knees? | 3 | 7,147 | 262 | $0.00085 |
| en | What's for lunch today? → Can you swap it for something quicker? | 8 | 21,780 | 649 | $0.00250 |
| es | ¿Algo más rápido para cenar hoy? | 4 | 10,611 | 348 | $0.00123 |
| es | ¿Qué puedo cocinar con garbanzos? | 4 | 10,128 | 360 | $0.00119 |
| es | ¿El entreno de hoy va bien si me molestan las rodillas? | 3 | 7,162 | 270 | $0.00085 |
| es | ¿Qué tengo hoy de comida? → ¿Me la cambias por algo más rápido? | 8 | 22,128 | 697 | $0.00256 |

**Custo médio por conversa:** en **US$ 0,00143**, es **US$ 0,00146**, média **US$ 0,00145**.

### Projeção mensal

| Assinantes | 10 conversas/mês | 30 conversas/mês | 100 conversas/mês |
|---:|---:|---:|---:|
| 100 | US$ 1,45 | US$ 4,34 | US$ 14,47 |
| 1.000 | US$ 14,47 | US$ 43,40 | US$ 144,66 |

Por assinante por mês: US$ 0,0145 (10), US$ 0,0434 (30), US$ 0,1447 (100).

## Limites que seguram o custo

| Limite | Padrão | Variável |
|---|---|---|
| Mensagens por assinante por dia | 30 | `ASSISTANT_DAILY_REQUESTS` |
| Orçamento por assinante por mês | US$ 0,50 | `ASSISTANT_MONTHLY_BUDGET_USD` |
| Mensagens por minuto | 5 | fixo no código |
| Tamanho da mensagem | 600 caracteres | fixo no código |

Com o teto de US$ 0,50, nenhum assinante passa de cerca de 345 conversas no mês nesta estimativa.
O custo real de cada requisição (tokens informados pela API) é gravado em `assistant_usage`. O
texto das conversas **não** é registrado em logs: ele fica só no histórico privado do assinante,
que pode apagá-lo.

## O que pode mudar o número real

- O tokenizador real pode contar diferente das razões usadas aqui. A medição `--live` resolve.
- Conversas mais longas do que as do teste custam mais; o histórico cortado limita o crescimento.
- Cache de prompt não foi usado nem considerado. Se o prefixo estável (sistema + ferramentas) atingir o mínimo cacheável do modelo, ativá-lo pode reduzir o custo de entrada; vale medir com `--live`.
