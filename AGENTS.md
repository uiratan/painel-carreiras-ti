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

Ao descobrir valor, regra de carreira, pendência resolvida ou mudança de situação, atualizar na mesma resposta os JSONs correspondentes em `data/` (e `atualizadoEm` em `data/perfil.json`). Mudança de situação vai só em `data/concursos.json`. Depois de alterar `data/` ou `site/`, rodar `npm run build` em `site/`; ele já roda `npm run validar` (ids, `cargoId` e campos removidos de `cargos.json`) antes do tsc e do vite.
