// Lista o que está vencido em ../../data/*.json (regras em src/lib/frescor.ts).
// Uso: npm run frescor [-- --json]
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hojeISO, itensVencidos } from '../src/lib/frescor.ts';

const DATA = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'data');
const ler = (nome) => JSON.parse(readFileSync(join(DATA, `${nome}.json`), 'utf8'));

const hoje = hojeISO();
const itens = itensVencidos({ cargos: ler('cargos'), concursos: ler('concursos'), pendencias: ler('pendencias') }, hoje);

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ hoje, total: itens.length, itens }, null, 2));
  process.exit(0);
}

const TITULOS = { concurso: 'Concursos', pendencia: 'Pendências', cargo: 'Fontes de cargos' };
console.log(`Itens vencidos em ${hoje}: ${itens.length}`);
for (const tipo of Object.keys(TITULOS)) {
  const doTipo = itens.filter((i) => i.tipo === tipo);
  if (!doTipo.length) continue;
  console.log(`\n${TITULOS[tipo]} (${doTipo.length})`);
  for (const i of doTipo) {
    console.log(`  - ${i.id} · ${i.orgao} · ${i.descricao.slice(0, 90)}`);
    for (const m of i.motivos) console.log(`      ${m}`);
  }
}
