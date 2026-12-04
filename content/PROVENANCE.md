# Origem e revisão do catálogo

## Números verificados

Fonte: `npm run content:validate` (relatório em `content/reports/validation.json`) e
`npm run db:counts` depois de `npm run db:import`.

| | Total | Publicados | Bilíngues (en-US + es-ES) | Válidos |
|---|---:|---:|---:|---:|
| Receitas | 153 | 153 | 153 | 153 |
| Exercícios | 108 | 108 | 108 | 108 |

“Válido” quer dizer que passou em todas as checagens abaixo **sem erro**. Os números saem dos
arquivos JSON que o importador carrega, não de estimativas, e o banco conta só o que está
publicado. Não há rascunhos nem fichas vazias no catálogo.

**Catálogo do MVP (Green Diet).** O gerador monta por padrão um catálogo enxuto e curado:
153 receitas, das quais 82 servem para jantar e 72 desses jantares são veganos (26 ficam prontos
em até 20 minutos, nos 6 arquétipos de jantar rápido de `content/source/arch-quick.ts`). Cafés da
manhã e lanches evitam castanhas, amendoim e gergelim sempre que o arquétipo permite, para que
perfis com restrições fechem a semana inteira. O catálogo completo (cerca de 1.300 receitas) ainda
pode ser gerado com `npx tsx content/scripts/generate-recipes.ts --force --full`.

## De onde vem o conteúdo

**Receitas: 100% originais.** O pipeline (`content/source/`, `content/scripts/generate-recipes.ts`)
combina componentes escritos para este projeto em en e es: arquétipos de preparo (bowl, ensopado,
tacos, dal…), ações de cozinha, sistemas de sabor, proteínas, vegetais e cereais. Cada receita
traz `provenance` com origem `original`, método, versão do gerador e uma chave de distinção. Nenhuma
receita, texto ou imagem foi copiada de sites, livros ou apps de terceiros. A geração é
determinística: rodar de novo produz os mesmos ids e textos.

**Exercícios: 100% originais.** Descrições, dicas, variações mais fáceis e mais difíceis e
contraindicações foram escritas para o projeto (`content/source/exercises-*.ts`), com
`provenance.origin = "original"`.

**Imagens: 100% originais, sem fotos.** Cada receita e cada exercício tem uma ilustração SVG
desenhada por código (`content/source/art-recipe.ts`, `content/source/art-exercise.ts`, gerada
em `public/art/` por `content/scripts/render-art.ts`):

- **receitas:** o recipiente vem do arquétipo (bowl, frigideira, assadeira, prato, copo) e cada
  pedaço de comida vem da lista real de ingredientes da receita, com forma e cor próprias por
  ingrediente; a cor do molho ou caldo também sai dos ingredientes;
- **exercícios:** uma figura na posição inicial (apagada) e na final, com seta de direção e o
  equipamento listado (cadeira, parede, degrau, colchonete, halteres, elástico, toalha).

Todas aparecem marcadas como “Ilustración/Illustration”, nunca como foto, e o validador falha se
faltar algum arquivo.

**Guias e desafios** (`content/guides.ts`, `content/gentle.ts`): textos originais bilíngues.

## O que foi validado automaticamente (todas as 153 receitas e 108 exercícios)

`content/scripts/validate.ts` sai com erro se qualquer item falhar em:

- schema (zod), ids e títulos únicos em cada idioma;
- traduções presentes, sem espanhol igual ao inglês e sem marcadores quebrados;
- todo ingrediente existe no dicionário, com a unidade esperada e quantidade presente; contagem plausível para itens em unidades (no máximo 12, ou 16 para tortilhas);
- coerência entre passos e ingredientes: cada ingrediente é usado em algum passo, e todo passo que diz usar um ingrediente o nomeia no texto, nos dois idiomas;
- dieta, alérgenos (inclusive dos extras opcionais) e a tag “rápida” **derivados dos ingredientes** e iguais aos declarados;
- tempo total = preparo + cozimento;
- substituições: o substituto existe, tem os alérgenos corretos e substitui algo que está na receita;
- quase-duplicatas: mesmo arquétipo com ingredientes principais parecidos (Jaccard ≥ 0,67) é erro;
- exercícios: dose coerente (repetições ou tempo), variações mais fáceis e mais difíceis existentes, sem padrões de movimento repetidos;
- cobertura por perfil (vegano, sem glúten, sem oleaginosas, sem soja…) por refeição, registrada no relatório.

Os testes (`npm test`) também verificam que os planos gerados para vários perfis nunca violam
um filtro rígido, nem por um extra opcional, e que nenhum item contado tem quantidade implausível
no catálogo inteiro.

## O que foi revisado e por quem

| Revisão | Escopo | Feita por |
|---|---|---|
| Validação automática | 100% das receitas e exercícios | script `validate.ts` |
| Leitura de amostras | amostras determinísticas por arquétipo (`content/scripts/sample.ts`), em es e en, durante o desenvolvimento | **IA** (Claude, que escreveu o pipeline) |
| Teste no navegador | receitas que apareceram nos planos das 3 personas da demo | **IA** |
| **Revisão humana** | **nenhuma até agora** | — |

O campo `provenance.review` de todas as receitas é `"automatic"`. O schema já aceita
`"automatic+sample"` para quando uma pessoa revisar amostras. **Recomendação antes do
lançamento:** um nutricionista ou chef revisa uma amostra por arquétipo (cerca de 50 receitas)
e uma pessoa nativa revisa o espanhol; depois disso, atualizar este arquivo e o campo `review`.

Exemplos de problemas achados e corrigidos nessas leituras: concordância de gênero e número em
espanhol e alho-poró com quantidade em gramas numa unidade contada (aparecia como “112 puerros”).
Quando dava para automatizar, a correção virou uma checagem do validador.

## Avisos ao assinante

- Receitas com alérgenos dependentes de marca (por exemplo, sulfitos no vinagre) trazem “confira o rótulo”.
- Os exercícios são gerais e não substituem orientação médica ou de fisioterapia; o app diz isso nas telas de movimento.
