# Atualizar o painel

Executar a seção "Rotina de atualização" do `AGENTS.md`, seguindo o método do mesmo arquivo.

Modo: `completa` se o argumento for "completa"; sem argumento, modo rápido.

- **Rápido:** `npm run frescor` em `site/`, concursos abertos e em andamento, vencidos da lista e busca de concursos novos.
- **Completa:** o rápido, mais pendências, leis e tabelas, fontes de cargos, autorizados e previstos e os importadores de `scripts/` quando houver dado novo.

Ao terminar: mostrar no chat o que mudou (com fonte e grau de cada valor), o que foi conferido sem mudança e o que continua vencido. Com `npm run build` passando, fazer commit e push na `master`. Se o build falhar, não commitar e explicar o erro.
