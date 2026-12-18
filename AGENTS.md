# Método do levantamento

Responder em português.

## Perfil e escopo

- O perfil (titulação, horas de qualificação, cursos, certificações, filhos), a linha de corte salarial (`criterioMinimo`) e as carreiras em escopo (`carreirasInteresse` e `carreirasDescartadas`) ficam em `data/perfil.json`. Ler esse arquivo antes de responder; não repetir esses dados aqui.
- Foco em Tecnologia da Informação. A unidade de organização é a carreira (fiscal, controle, tribunais, legislativa, financeira e bancária, agências reguladoras). Dentro da carreira, cada lei tem a própria tabela.
- Concursos abertos, previstos, autorizados e com prova futura entram como ingresso.

## Método obrigatório

1. Organizar pela carreira. Dentro dela, a lei define a tabela, os adicionais e os órgãos. Separar cargo ou especialidade de TI de carreira em que TI é área de prova, graduação aceita ou atribuição. Não citar cursinho nem portal como fonte.
2. O MCP PCI (`mcp.pciconcursos.com.br/mcp`) só lista concursos abertos ou prestes a abrir. Nunca concluir "não existe" só por ele; complementar com busca na web (tribunais, TCEs, Senado, BC, previstos/PLOA).
3. O salário do PCI é o teto do concurso, não do cargo. Confirmar o salário do cargo de TI na notícia; se não constar, abrir o edital oficial.
4. Edital atrás de captcha: não burlar. Buscar o PDF em outra fonte e dizer qual foi.
5. Conferir a lei da carreira (cada uma define cargos, salários e adicionais) e calcular o total para o perfil de `data/perfil.json`, com os títulos e cursos onde a lei dá adicional. Reconferir na lei antes de afirmar.
6. Levantar também os auxílios e demais verbas de cada carreira (alimentação, refeição, saúde, pré-escolar/creche, transporte, educação, triênios, gratificações de desempenho) e informar o total mensal bruto, com cada componente separado. Comparar a linha de corte tanto pelo salário do cargo quanto pelo total. Parcelas variáveis ficam fora da soma.
7. Buscar a lei ou tabela oficial vigente (editais podem estar defasados) e registrar salário inicial, final de carreira e regras de evolução.
8. Informar sempre a fonte de cada valor e se foi lido no edital, na lei/tabela oficial ou só em notícia. Valores calculados sobre tabela oficial devem ser marcados como cálculo.

## Dados

Os JSONs em `data/` são a fonte única do levantamento e alimentam o painel em `site/`:

- `data/perfil.json`: perfil padrão, linha de corte, carreiras em escopo e data da última atualização.
- `data/carreiras.json`: resumo e leis gerais das carreiras em escopo.
- `data/cargos.json`: cargos, tabelas, componentes fixos e variáveis (fora da soma), regras de adicional, auxílios, evolução na carreira e selo de fonte (`lei`, `edital`, `compilacao`, `noticia`). Não guarda situação de concurso nem pendências.
- `data/concursos.json`: concursos abertos, em andamento, autorizados, previstos e vigentes. Cada concurso exige `cargoId` de um cargo existente; é a única fonte da situação, e a do cargo é derivada dela no painel.
- `data/pendencias.json`: somente pendências abertas de verificação em fonte primária, parcelas variáveis e fatos futuros. Usar `cargoId` quando a pendência for de um cargo; sem ele, vale para a carreira inteira.
- `data/trts.json`: ranking dos TRTs para Analista Judiciário de TI (nomeações, vacâncias, provimento, último e próximo concurso).
- `data/editais.json`: editais de tribunais para cargos de TI (cronograma, estrutura da prova, regras, retificações, inscritos e temas de conteúdo), base da aba de comparativo de editais.

Ler os arquivos relevantes antes de responder e partir deles, reconferindo valores e situações que possam ter mudado.

## Manutenção

Ao descobrir valor, regra de carreira, pendência resolvida ou mudança de situação, atualizar na mesma resposta os JSONs correspondentes em `data/` (e `atualizadoEm` em `data/perfil.json`). Mudança de situação vai só em `data/concursos.json`. Depois de alterar `data/` ou `site/`, rodar `npm run build` em `site/`; ele já roda `npm run validar` (ids, `cargoId`, `verificadoEm` e campos removidos de `cargos.json`) antes do tsc e do vite.

Todo concurso e toda pendência têm `verificadoEm` (AAAA-MM-DD): a data da última conferência em fonte, mesmo que nada tenha mudado. Nos cargos, o equivalente é `fonte.dataLeitura`. As regras de vencimento ficam em `site/src/lib/frescor.ts` e o painel marca os vencidos com "A reconferir".

## Rotina de atualização

Executada quando pedida no chat (`/atualizar` para o modo rápido ou `/atualizar completa`).

1. Em `site/`, rodar `npm ci` (se faltar `node_modules`) e `npm run frescor`. A lista de vencidos é o ponto de partida.
2. **Modo rápido:**
   - Conferir os concursos abertos e em andamento e os vencidos da lista: inscrições, retificações, prova, resultado, homologação e nomeações. Seguir o método acima (salário do cargo no edital, fonte de cada valor).
   - Procurar concursos novos com cargo ou área de TI nas carreiras em escopo: MCP PCI quando disponível e sempre busca na web (tribunais, TCEs, Senado, Câmara, BC, agências, Sefaz).
   - Atualizar `situacao`, datas e `verificadoEm` em `data/concursos.json`. Concurso novo exige um cargo existente em `data/cargos.json`; se o cargo não existir, criá-lo com tabela e fonte conforme o método.
3. **Modo completo (inclui o rápido):**
   - Pendências vencidas de `data/pendencias.json`: resolver (atualizar o dado e remover a pendência) ou atualizar `verificadoEm`.
   - Leis e tabelas: reajustes, leis novas da carreira e fontes de cargos vencidas (atualizar valores e `fonte.dataLeitura`).
   - Autorizados e previstos: portarias de autorização, PLOA e anúncios oficiais.
4. **Quando sair** um novo Anexo IV (CSJT) ou um novo iGovTIC-JUD, rodar o importador correspondente em `scripts/`.
5. Atualizar `atualizadoEm` em `data/perfil.json` e rodar `npm run build` em `site/`. Com o build quebrado, não commitar.
6. Resumo no chat: o que mudou (concurso, cargo ou pendência), com a fonte e o grau (lei, edital, notícia, cálculo) de cada valor; o que foi conferido sem mudança; o que continua vencido e por quê.
7. Commit e push na `master` (o push publica o painel), com uma mensagem que diga o modo e o que foi conferido, por exemplo "Atualização rápida: N concursos conferidos, X mudou de situação".
