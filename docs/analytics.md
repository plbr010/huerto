# Analytics de ativação (sem dados pessoais)

Implementação: [`src/lib/server/analytics.ts`](../src/lib/server/analytics.ts). Os eventos ficam
na tabela `analytics_events` do próprio banco; **nada é enviado a serviços de terceiros**.

## Como funciona

- **Id pseudônimo:** `anon_id = HMAC-SHA256(ANALYTICS_SALT, subscriber_id)`, truncado em 24
  caracteres. Sem o salt não dá para voltar ao assinante. Nunca guardamos e-mail, nome ou o
  `external_id` do parceiro.
- **Lista fechada:** só os nomes abaixo são aceitos, e cada um só aceita as propriedades
  listadas. Os valores precisam ser enumerações curtas (`[a-z_]{1,32}`), booleanos ou números
  pequenos. Qualquer outra coisa é descartada antes de gravar.
- O cliente só consegue disparar uma lista ainda menor (`trackAction`):
  `cook_mode_started`, `workout_started`, `shopping_list_opened`. Todo o resto é registrado pelo
  servidor, dentro da ação que o causou.
- `shopping_item_checked` está na lista permitida, mas ainda não é disparado.

## Eventos

| Evento | Propriedades |
|---|---|
| `app_opened` | — |
| `plan_generated` | `generation` |
| `plan_regenerated` | — |
| `recipe_opened` | `source` |
| `cook_mode_started` | — |
| `meal_completed` | `slot` |
| `meal_swapped` | `slot` |
| `swap_undone` | — |
| `favorite_added` | — |
| `shopping_list_opened` | — |
| `shopping_item_checked` | — |
| `workout_started` | `focus` |
| `workout_completed` | `focus` |
| `checkin_saved` | — |
| `weekly_review_completed` | `applied_count` |
| `preferences_updated` | — |
| `assistant_message_sent` | `simulated` |
| `assistant_proposal_applied` | `kind` |
| `guide_opened` | — |
| `challenge_day_completed` | — |
| `data_exported` | — |

## O que nunca é coletado

Peso, energia, humor, notas do registro, alergias, dieta, ingredientes excluídos, objetivos,
texto ou conteúdo do chat do assistente, receitas específicas, e-mail, nome, IP e user agent.
`checkin_saved` registra só que houve um registro, sem nenhum valor.

## Métricas de ativação sugeridas

- **Ativação D1:** `plan_generated`, e depois `meal_completed` ou `cook_mode_started` em até 24 h.
- **Hábito na semana 1:** 3 ou mais dias com `meal_completed` ou `workout_completed`.
- **Uso do plano:** `meal_swapped` / `swap_undone` (trocas desfeitas sugerem sugestões ruins).
- **Ritual:** `weekly_review_completed` por semana ativa.

Ao excluir a conta, os eventos pseudônimos continuam, mas não há mais nenhum dado que os ligue à pessoa.
