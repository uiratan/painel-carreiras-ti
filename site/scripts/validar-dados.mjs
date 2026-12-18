// Valida a integridade referencial de ../../data/*.json antes do build.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'data');
const erros = [];

function ler(nome) {
  const caminho = join(DATA, `${nome}.json`);
  try {
    return JSON.parse(readFileSync(caminho, 'utf8'));
  } catch (e) {
    erros.push(`${nome}.json: não foi possível ler (${e.message})`);
    return [];
  }
}

function duplicados(nome, registros) {
  const vistos = new Set();
  for (const r of registros) {
    if (typeof r.id !== 'string' || !r.id) erros.push(`${nome}.json: registro sem id`);
    else if (vistos.has(r.id)) erros.push(`${nome}.json: id duplicado "${r.id}"`);
    else vistos.add(r.id);
  }
  return vistos;
}

const HOJE = new Date().toISOString().slice(0, 10);

function verificadoEmValido(nome, r) {
  const v = r.verificadoEm;
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) {
    erros.push(`${nome}.json: "${r.id}" sem verificadoEm válido (AAAA-MM-DD)`);
  } else if (v > HOJE) {
    erros.push(`${nome}.json: "${r.id}" com verificadoEm no futuro (${v})`);
  }
}

const cargos = ler('cargos');
const concursos = ler('concursos');
const pendencias = ler('pendencias');

const idsCargos = duplicados('cargos', cargos);
duplicados('concursos', concursos);
duplicados('pendencias', pendencias);

for (const c of cargos) {
  for (const campo of ['situacaoConcurso', 'pendencias']) {
    if (campo in c) erros.push(`cargos.json: cargo "${c.id}" ainda tem o campo "${campo}"`);
  }
}

for (const c of concursos) {
  if (typeof c.cargoId !== 'string' || !c.cargoId) erros.push(`concursos.json: concurso "${c.id}" sem cargoId`);
  else if (!idsCargos.has(c.cargoId)) erros.push(`concursos.json: concurso "${c.id}" aponta para cargo inexistente "${c.cargoId}"`);
  verificadoEmValido('concursos', c);
}

for (const p of pendencias) {
  verificadoEmValido('pendencias', p);
  if ('cargoId' in p && !idsCargos.has(p.cargoId)) {
    erros.push(`pendencias.json: pendência "${p.id}" aponta para cargo inexistente "${p.cargoId}"`);
  }
}

if (erros.length) {
  console.error(`Dados inválidos (${erros.length} erro${erros.length > 1 ? 's' : ''}):`);
  for (const e of erros) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`Dados válidos: ${cargos.length} cargos, ${concursos.length} concursos, ${pendencias.length} pendências.`);
