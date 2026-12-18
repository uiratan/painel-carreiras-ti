# Painel de Carreiras TI

Levantamento de concursos públicos com cargo ou área de Tecnologia da Informação nas carreiras fiscal, de controle, tribunais, legislativa, financeira e bancária e agências reguladoras. O critério é remuneração acima de R$ 20 mil, medida pelo salário do cargo e pelo total bruto com adicionais e auxílios.

Cada cargo traz salário inicial, final de carreira, regras de evolução, adicionais de titulação, auxílios e a fonte de cada valor, lida na lei ou tabela oficial vigente sempre que existe.

![Oportunidades: concursos ativos com ingresso, total do perfil e corte](docs/img/oportunidades.png)

## Estrutura

```
data/      fonte única do levantamento (JSON)
site/      painel em Vite + React + TypeScript + Recharts que lê data/
scripts/   scripts de manutenção dos dados
AGENTS.md  método de pesquisa (o perfil fica em data/perfil.json)
```

### `data/`

| Arquivo | Conteúdo |
|---|---|
| `perfil.json` | Perfil padrão (mestrado, cursos, certificações, filhos, linha de corte) e `atualizadoEm` |
| `carreiras.json` | Resumo e leis gerais das 6 carreiras em escopo |
| `cargos.json` | Cargos com `ingresso`, `topo`, componentes fixos/variáveis/condicionais, `adicionais`, `auxilios`, `evolucao` e `fonte` |
| `concursos.json` | Concursos abertos, em andamento, autorizados, previstos e vigentes, cada um ligado ao cargo por `cargoId` |
| `pendencias.json` | O que ainda falta confirmar em fonte primária, parcelas variáveis e fatos futuros; `cargoId` quando a pendência é de um cargo |
| `trts.json` | Ranking dos 24 TRTs para Analista Judiciário de TI (nomeações, vacâncias, provimento, último e próximo concurso) |
| `editais.json` | Editais de tribunais para cargos de TI: cronograma, estrutura da prova, retificações, inscritos e temas de conteúdo |

A situação do concurso fica só em `concursos.json`. O cargo não guarda situação nem pendências: o painel deriva a situação do concurso mais relevante do cargo (aberto > em andamento > autorizado > previsto > suspenso > homologado; sem concurso, "sem previsão") e junta as pendências pelo `cargoId`.

`npm run validar` (em `site/`) confere ids duplicados, `cargoId` obrigatório e existente em `concursos.json`, `cargoId` existente em `pendencias.json`, `verificadoEm` válido em concursos e pendências e a ausência de `situacaoConcurso`/`pendencias` em `cargos.json`. O `npm run build` roda essa validação antes.

### Atualização

Cada concurso e cada pendência guardam `verificadoEm`, a data da última conferência; nos cargos vale `fonte.dataLeitura`. `npm run frescor` (em `site/`; `-- --json` para saída estruturada) lista o que está vencido, pelas regras de `site/src/lib/frescor.ts`:

- concurso "aberto" com inscrição encerrada ou prova já realizada;
- validade do concurso terminada;
- conferência mais antiga que 3 dias (aberto), 7 (em andamento) ou 30 (autorizado, previsto, suspenso e pendências);
- fonte do cargo lida há mais de 180 dias.

O painel mostra no cabeçalho quantos itens estão vencidos e marca cada um com "A reconferir" (o motivo aparece ao passar o mouse). Uma automação agendada do Grok Build roda todo dia a rotina descrita em `AGENTS.md` e abre um PR com as mudanças e as fontes. O workflow `.github/workflows/pages.yml` valida o PR e publica depois do merge.

Campos principais de cada cargo:

- `ingresso` e `topo`: vencimento ou subsídio fixo no início e no fim da carreira, sem função comissionada. `null` quando não há fonte oficial; nesse caso existe uma pendência correspondente.
- `componentes`: parcelas separadas por tipo. Só as `fixo` entram na soma; `variavel` (prêmios, produtividade, pontos) e `condicional` ficam fora.
- `adicionais`: regra de adicional por titulação e cursos (`multiplo_vr`, `percentual_base`, `pontos`, `valor_fixo` ou `nenhum`).
- `auxilios`: alimentação, saúde, pré-escolar, transporte etc., com valor e se entram no total padrão.
- `evolucao`: estrutura (classes, padrões), padrão inicial e final, interstício, anos mínimos até o topo, regras, impacto do mestrado e vigência da tabela.
- `fonte.grau`: `lei` (lei ou tabela oficial), `edital`, `compilacao` ou `noticia`, com descrição, URL e data de leitura.

## Painel

Publicado em **https://uiratan.github.io/painel-carreiras-ti/**. O workflow `.github/workflows/pages.yml` faz o build e publica a cada push na `master`; em pull requests, só roda o build (validação, tipos e vite).

Para rodar localmente:

```bash
cd site
npm install
npm run dev      # http://localhost:5173
npm run validar  # integridade referencial de data/
npm run frescor  # itens vencidos (prazos e conferências antigas)
npm run build    # validação + checagem de tipos + build de produção em site/dist
```

O painel importa os JSONs pelo alias `@data` (definido em `vite.config.ts` e `tsconfig.json`). Tem cinco abas:

1. **Oportunidades** (inicial): concursos abertos, em andamento, autorizados e previstos, da data mais próxima (fim da inscrição ou prova) para a mais distante, com banca, vagas de TI, ingresso, total com o perfil e se passa no corte.
2. **Remuneração**: resumo do perfil com a calculadora recolhida (recalcula o adicional de cada carreira pela regra da lei), quantos passam no corte pelo ingresso e pelo total, filtros (carreira, situação, corte, busca e cargos sem TI confirmado), gráfico comparativo e tabela de cargos ordenável pelo cabeçalho.
3. **Carreiras**: resumo e leis de cada carreira, seus cargos (ingresso → topo) e concursos homologados/vigentes.
4. **Tribunais**: ranking dos TRTs e comparativo de editais.
5. **Pendências**: agrupadas por carreira e por cargo; as sem `cargoId` ficam em "Carreira inteira".

![Remuneração: perfil, indicadores, filtros e gráfico](docs/img/remuneracao.png)

### Gráfico comparativo

Total mensal bruto no ingresso, separando salário fixo, adicional do perfil e auxílios, com a linha de corte:

![Gráfico de ingresso + perfil + auxílios](docs/img/grafico-ingresso.png)

Salário inicial e final de carreira de cada cargo:

![Gráfico de salário inicial até o final de carreira](docs/img/grafico-carreira.png)

### Detalhe do cargo

Clicar num cargo em qualquer aba (ou numa barra do gráfico) abre uma janela central em duas colunas: à esquerda a remuneração (fixos, adicional do perfil, auxílios e variáveis fora da soma) e a evolução até o topo; à direita os concursos e as pendências do cargo, e a lei e fonte. O endereço recebe `#cargo=<id>`, que serve de link direto. Fecha com Esc, com o botão ou clicando fora.

![Detalhe do cargo com concursos e pendências](docs/img/detalhe-cargo.png)

### Carreiras, tribunais e pendências

![Aba de carreiras](docs/img/carreiras.png)

![Aba de tribunais](docs/img/tribunais.png)

![Aba de pendências agrupadas por cargo](docs/img/pendencias.png)

## Método

As regras completas estão em `AGENTS.md`. Em resumo:

- A unidade é a carreira; a lei de cada carreira define tabela, adicionais e órgãos.
- Fonte primária sempre que possível (lei, tabela oficial, edital). Cursinhos e portais de concurso não são fonte. Edital atrás de captcha não é burlado; o PDF é buscado em outra fonte oficial.
- O salário divulgado em listas de concursos é o teto do concurso, não do cargo; o valor do cargo de TI é conferido no edital ou na lei.
- Valores calculados (reajuste aplicado sobre tabela oficial, por exemplo) são marcados como cálculo na descrição da fonte.
- Ao descobrir valor novo, regra ou mudança de situação, os JSONs de `data/` e `perfil.atualizadoEm` são atualizados juntos.
