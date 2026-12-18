// Também é importado pelo Node em scripts/checar-frescor.mjs: só sintaxe TypeScript apagável e imports de tipo.
import type { Cargo, Concurso, Pendencia, SituacaoConcurso } from './types';

/** Dias sem conferência até o item ser considerado vencido. */
export const DIAS_CONFERENCIA: Partial<Record<SituacaoConcurso, number>> = {
  aberto: 3,
  em_andamento: 7,
  autorizado: 30,
  previsto: 30,
  suspenso: 30,
};
export const DIAS_PENDENCIA = 30;
export const DIAS_FONTE_CARGO = 180;

export type TipoItemFrescor = 'concurso' | 'pendencia' | 'cargo';

export interface ItemVencido {
  tipo: TipoItemFrescor;
  id: string;
  cargoId?: string;
  orgao: string;
  descricao: string;
  motivos: string[];
}

export interface DadosFrescor {
  cargos: Cargo[];
  concursos: Concurso[];
  pendencias: Pendencia[];
}

export function hojeISO(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function diasDesde(data: string, hoje: string): number {
  return Math.floor((Date.parse(hoje) - Date.parse(data)) / 86_400_000);
}

/** "2027-06" vale até o fim do mês; a comparação é lexical. */
function fimDoPeriodo(data: string): string {
  return data.length === 7 ? `${data}-31` : data.length === 4 ? `${data}-12-31` : data;
}

function br(data: string): string {
  const [a, m, d] = data.split('-');
  return d ? `${d}/${m}/${a}` : m ? `${m}/${a}` : a;
}

export function motivosConcurso(c: Concurso, hoje = hojeISO()): string[] {
  const motivos: string[] = [];
  if (c.situacao === 'aberto' && c.inscricaoFim && c.inscricaoFim < hoje) {
    motivos.push(`inscrições encerraram em ${br(c.inscricaoFim)} e a situação continua "aberto"`);
  }
  if (c.situacao === 'aberto' && c.dataProva && c.dataProva < hoje) {
    motivos.push(`a prova de ${br(c.dataProva)} já ocorreu e a situação continua "aberto"`);
  }
  if (c.validadeAte && fimDoPeriodo(c.validadeAte) < hoje) {
    motivos.push(`a validade terminou em ${br(c.validadeAte)}`);
  }
  const limite = DIAS_CONFERENCIA[c.situacao];
  if (limite !== undefined) {
    const dias = diasDesde(c.verificadoEm, hoje);
    if (dias > limite) motivos.push(`conferido há ${dias} dias (limite de ${limite} para "${c.situacao}")`);
  }
  return motivos;
}

export function motivosPendencia(p: Pendencia, hoje = hojeISO()): string[] {
  if (p.resolvida) return [];
  const dias = diasDesde(p.verificadoEm, hoje);
  return dias > DIAS_PENDENCIA ? [`conferida há ${dias} dias (limite de ${DIAS_PENDENCIA})`] : [];
}

export function motivosCargo(c: Cargo, hoje = hojeISO()): string[] {
  const dias = diasDesde(c.fonte.dataLeitura, hoje);
  return dias > DIAS_FONTE_CARGO ? [`fonte lida há ${dias} dias (limite de ${DIAS_FONTE_CARGO})`] : [];
}

export function itensVencidos({ cargos, concursos, pendencias }: DadosFrescor, hoje = hojeISO()): ItemVencido[] {
  const itens: ItemVencido[] = [];
  for (const c of concursos) {
    const motivos = motivosConcurso(c, hoje);
    if (motivos.length) itens.push({ tipo: 'concurso', id: c.id, cargoId: c.cargoId, orgao: c.orgao, descricao: c.edital, motivos });
  }
  for (const p of pendencias) {
    const motivos = motivosPendencia(p, hoje);
    if (motivos.length) itens.push({ tipo: 'pendencia', id: p.id, cargoId: p.cargoId, orgao: p.orgao, descricao: p.descricao, motivos });
  }
  for (const c of cargos) {
    const motivos = motivosCargo(c, hoje);
    if (motivos.length) itens.push({ tipo: 'cargo', id: c.id, cargoId: c.id, orgao: c.orgao, descricao: c.cargo, motivos });
  }
  return itens;
}
