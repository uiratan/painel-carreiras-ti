# Painel de Carreiras TI

Levantamento de concursos públicos com cargo ou área de Tecnologia da Informação nas carreiras fiscal, de controle, tribunais, legislativa, financeira e bancária e agências reguladoras. O critério é remuneração acima de R$ 20 mil, medida pelo salário do cargo e pelo total bruto com adicionais e auxílios.

Cada cargo traz salário inicial, final de carreira, regras de evolução, adicionais de titulação, auxílios e a fonte de cada valor, lida na lei ou tabela oficial vigente sempre que existe.

## Estrutura

```
data/   fonte única do levantamento (JSON)
site/   painel em Vite + React + TypeScript + Recharts que lê data/
AGENTS.md  método de pesquisa (o perfil fica em data/perfil.json)
```

### `data/`

| Arquivo | Conteúdo |
|---|---|
| `perfil.json` | Perfil padrão (mestrado, cursos, certificações, filhos, linha de corte) e `atualizadoEm` |
| `carreiras.json` | Resumo e leis gerais das 6 carreiras em escopo |
| `cargos.json` | Cargos com `ingresso`, `topo`, componentes fixos/variáveis/condicionais, `adicionais`, `auxilios`, `evolucao` e `fonte` |
| `concursos.json` | Concursos abertos, em andamento, autorizados, previstos e vigentes |
| `pendencias.json` | O que ainda falta confirmar em fonte primária, parcelas variáveis e fatos futuros |

Campos principais de cada cargo:

- `ingresso` e `topo`: vencimento ou subsídio fixo no início e no fim da carreira, sem função comissionada. `null` quando não há fonte oficial; nesse caso existe uma pendência correspondente.
- `componentes`: parcelas separadas por tipo. Só as `fixo` entram na soma; `variavel` (prêmios, produtividade, pontos) e `condicional` ficam fora.
- `adicionais`: regra de adicional por titulação e cursos (`multiplo_vr`, `percentual_base`, `pontos`, `valor_fixo` ou `nenhum`).
- `auxilios`: alimentação, saúde, pré-escolar, transporte etc., com valor e se entram no total padrão.
- `evolucao`: estrutura (classes, padrões), padrão inicial e final, interstício, anos mínimos até o topo, regras, impacto do mestrado e vigência da tabela.
- `fonte.grau`: `lei` (lei ou tabela oficial), `edital`, `compilacao` ou `noticia`, com descrição, URL e data de leitura.

## Painel

```bash
cd site
npm install
npm run dev      # http://localhost:5173
npm run build    # checagem de tipos + build de produção em site/dist
```

O painel importa os JSONs pelo alias `@data` (definido em `vite.config.ts` e `tsconfig.json`). Ele mostra:

- indicadores (quantos passam no corte pelo ingresso e pelo total, cargos com lei oficial, com final de carreira, pendências abertas);
- calculadora do perfil, que recalcula o adicional de cada carreira pela regra da lei;
- gráfico comparativo em dois modos: ingresso + perfil + auxílios, e salário inicial → final de carreira;
- tabela de cargos com o detalhamento de parcelas, evolução na carreira, auxílios e fonte;
- abas de carreiras/concursos e de pendências.

## Método

As regras completas estão em `AGENTS.md`. Em resumo:

- A unidade é a carreira; a lei de cada carreira define tabela, adicionais e órgãos.
- Fonte primária sempre que possível (lei, tabela oficial, edital). Cursinhos e portais de concurso não são fonte. Edital atrás de captcha não é burlado; o PDF é buscado em outra fonte oficial.
- O salário divulgado em listas de concursos é o teto do concurso, não do cargo; o valor do cargo de TI é conferido no edital ou na lei.
- Valores calculados (reajuste aplicado sobre tabela oficial, por exemplo) são marcados como cálculo na descrição da fonte.
- Ao descobrir valor novo, regra ou mudança de situação, os JSONs de `data/` e `perfil.atualizadoEm` são atualizados juntos.
