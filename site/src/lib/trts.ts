import type { PontoAnexoIV, Tribunal } from './types';

export type BaseIndicador = 'loa' | 'anexo_v' | 'historico';
export type Confianca = 'alta' | 'media' | 'baixa';

export interface AgregadoAnalistas {
  ref: string;
  ocupados: number;
  vagos: number;
  naoEstaveis: number;
  pctPadrao13: number | null;
  aposentadoriasAno: number | null;
  nomeacoesAnalistasAno: number;
}

export interface ResultadoTRT {
  t: Tribunal;
  autorizacoes: number | null;
  anoAutorizacoes: number | null;
  estimLOA: number | null;
  estimAnexoV: number | null;
  estimHistorico: number | null;
  indicador: number | null;
  base: BaseIndicador | null;
  metricasTI: number;
  confianca: Confianca;
  rotatividadeTI: number | null;
  vagasCriacaoTI: number;
  mesesAteEvento: number | null;
  eventoDescricao: string | null;
  agregado: AgregadoAnalistas | null;
}

export const LABELS_BASE: Record<BaseIndicador, string> = {
  loa: 'Autorizações LOA × participação de TI',
  anexo_v: 'Média anual de nomeações de TI (lista oficial de nomeados)',
  historico: 'Nomeados de TI ÷ anos de validade',
};

export const LABELS_CONFIANCA: Record<Confianca, string> = {
  alta: 'Alta',
  media: 'Média',
  baixa: 'Baixa',
};

export const LABELS_SELO_TRT: Record<string, string> = {
  edital: 'Edital',
  ato_oficial: 'Ato oficial (DOU/DEJT/Congresso)',
  transparencia: 'Transparência do tribunal',
  csjt_cnj: 'CSJT/CNJ',
  calculo: 'Cálculo',
};

function mesesEntre(a: Date, b: Date): number {
  return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
}

function refParaData(ref: string): Date {
  const [a, m] = ref.split('-').map(Number);
  return new Date(a, m - 1, 1);
}

/** Remove pontos de aposentados que saltam e voltam no período seguinte (erro de preenchimento da série). */
export function aposentadosLimpos(serie: PontoAnexoIV[]): PontoAnexoIV[] {
  const pts = serie.filter((p) => p.aposentados !== null);
  return pts.filter((p, i) => {
    if (i === 0 || i === pts.length - 1) return true;
    const d1 = (p.aposentados as number) - (pts[i - 1].aposentados as number);
    const d2 = (pts[i + 1].aposentados as number) - (p.aposentados as number);
    return !(Math.abs(d1) > 25 && Math.abs(d2) > 25 && Math.sign(d1) !== Math.sign(d2));
  });
}

export function agregadoAnalistas(serie: PontoAnexoIV[]): AgregadoAnalistas | null {
  if (!serie.length) return null;
  const ultimo = serie[serie.length - 1];
  const limpos = aposentadosLimpos(serie);
  let aposentadoriasAno: number | null = null;
  if (limpos.length >= 2) {
    const fim = limpos[limpos.length - 1];
    const dataFim = refParaData(fim.ref);
    const alvo = limpos
      .filter((p) => mesesEntre(refParaData(p.ref), dataFim) >= 24)
      .sort((a, b) => b.ref.localeCompare(a.ref))
      .find((p) => mesesEntre(refParaData(p.ref), dataFim) <= 48);
    if (alvo) {
      const anos = mesesEntre(refParaData(alvo.ref), dataFim) / 12;
      const delta = (fim.aposentados as number) - (alvo.aposentados as number);
      aposentadoriasAno = delta >= 0 ? delta / anos : null;
    }
  }
  return {
    ref: ultimo.ref,
    ocupados: ultimo.ocupados,
    vagos: ultimo.vagos,
    naoEstaveis: ultimo.naoEstaveis,
    pctPadrao13: ultimo.padrao13 !== null && ultimo.ocupados > 0 ? ultimo.padrao13 / ultimo.ocupados : null,
    aposentadoriasAno,
    // Estágio probatório dura 3 anos: os não estáveis são os nomeados nesse intervalo.
    nomeacoesAnalistasAno: ultimo.naoEstaveis / 3,
  };
}

function contarMetricasTI(t: Tribunal): number {
  const metricas = [
    t.ultimoConcurso?.fonte,
    t.nomeadosTI.fonte && t.nomeadosTI.valor !== null,
    t.vacanciasTI.fonte && t.vacanciasTI.valor !== null,
    t.cargosVagosTI.fonte && t.cargosVagosTI.valor !== null,
    t.quadroOcupadoTI.fonte && t.quadroOcupadoTI.valor !== null,
    t.nomeacoesTIPorAno.fonte && t.nomeacoesTIPorAno.valor !== null,
    t.participacaoTINomeacoes.fonte && t.participacaoTINomeacoes.valor !== null,
  ];
  return metricas.filter(Boolean).length;
}

export function calcularTRT(t: Tribunal, hoje = new Date()): ResultadoTRT {
  const provs = [...t.provimentoLOA].sort((a, b) => b.ano - a.ano);
  const prov = provs.find((p) => p.autorizacoes !== null) ?? null;
  const autorizacoes = prov?.autorizacoes ?? null;

  const part = t.participacaoTINomeacoes.valor;
  const estimLOA = autorizacoes !== null && part !== null ? autorizacoes * part : null;

  let estimAnexoV: number | null = null;
  const porAno = t.nomeacoesTIPorAno.valor;
  if (porAno) {
    const anoAtual = hoje.getFullYear();
    const anos = Object.keys(porAno).map(Number).filter((a) => a >= anoAtual - 2 && a <= anoAtual);
    if (anos.length) estimAnexoV = anos.reduce((s, a) => s + porAno[String(a)], 0) / anos.length;
  }

  let estimHistorico: number | null = null;
  const uc = t.ultimoConcurso;
  if (uc?.homologacao && t.nomeadosTI.valor !== null) {
    const ini = new Date(uc.homologacao);
    const fim = uc.validadeAte && new Date(uc.validadeAte) < hoje ? new Date(uc.validadeAte) : hoje;
    const anos = mesesEntre(ini, fim) / 12;
    if (anos >= 0.5) estimHistorico = t.nomeadosTI.valor / anos;
  }

  let base: BaseIndicador | null = null;
  let indicador: number | null = null;
  // Nomeações observadas vêm antes da conta da LOA: a LDO permite repor sem autorização
  // vagas que não geram despesa (posse em cargo inacumulável etc.), que a LOA não captura.
  if (estimAnexoV !== null) {
    base = 'anexo_v';
    indicador = estimAnexoV;
  } else if (estimHistorico !== null) {
    base = 'historico';
    indicador = estimHistorico;
  } else if (estimLOA !== null) {
    base = 'loa';
    indicador = estimLOA;
  }

  const metricasTI = contarMetricasTI(t);
  const confianca: Confianca = metricasTI >= 4 ? 'alta' : metricasTI >= 2 ? 'media' : 'baixa';

  let rotatividadeTI: number | null = null;
  const vac = t.vacanciasTI;
  if (vac.valor !== null && t.quadroOcupadoTI.valor) {
    const nAnos = vac.anos ? Math.max(Object.keys(vac.anos).length, 1) : 1;
    rotatividadeTI = vac.valor / nAnos / t.quadroOcupadoTI.valor;
  }

  let mesesAteEvento: number | null = null;
  let eventoDescricao: string | null = null;
  if (uc?.situacao === 'vigente' && uc.validadeAte) {
    mesesAteEvento = mesesEntre(hoje, new Date(uc.validadeAte));
    eventoDescricao = 'até o fim da validade';
  }

  const vagasCriacaoTI = t.criacaoCargosTI?.analistaTI ?? 0;

  return {
    t,
    autorizacoes,
    anoAutorizacoes: prov?.ano ?? null,
    estimLOA,
    estimAnexoV,
    estimHistorico,
    indicador,
    base,
    metricasTI,
    confianca,
    rotatividadeTI,
    vagasCriacaoTI,
    mesesAteEvento,
    eventoDescricao,
    agregado: agregadoAnalistas(t.analistasAnexoIV.serie),
  };
}

/**
 * Rateio do CSJT: proporcional a (KTL/FTSJud)², com teto nos cargos vagos de cada TRT
 * e arredondamento pelos maiores restos. Com total de 294 reproduz a distribuição de 2026.
 */
export function simularRateio(tribunais: Tribunal[], total: number, excluidos: string[]): Map<string, number> {
  const elegiveis = tribunais.filter(
    (t) => !excluidos.includes(t.id) && t.ktlFtsJud.valor !== null && t.cargosVagosTotal.valor !== null
  );
  const peso = new Map(elegiveis.map((t) => [t.id, (t.ktlFtsJud.valor as number) ** 2]));
  const teto = new Map(elegiveis.map((t) => [t.id, t.cargosVagosTotal.valor as number]));
  const bruto = new Map<string, number>();
  const ativos = new Set(peso.keys());
  let restante = total;

  for (;;) {
    const soma = [...ativos].reduce((s, id) => s + (peso.get(id) as number), 0);
    if (!soma) break;
    const estourados = [...ativos].filter((id) => (restante * (peso.get(id) as number)) / soma > (teto.get(id) as number));
    if (!estourados.length) {
      ativos.forEach((id) => bruto.set(id, (restante * (peso.get(id) as number)) / soma));
      break;
    }
    estourados.forEach((id) => {
      bruto.set(id, teto.get(id) as number);
      restante -= teto.get(id) as number;
      ativos.delete(id);
    });
  }

  const final = new Map([...bruto].map(([id, v]) => [id, Math.floor(v)]));
  let sobra = Math.round(total - [...final.values()].reduce((s, v) => s + v, 0));
  const porResto = [...bruto].sort((a, b) => b[1] - Math.floor(b[1]) - (a[1] - Math.floor(a[1])));
  for (const [id] of porResto) {
    if (sobra <= 0) break;
    if ((final.get(id) as number) < (teto.get(id) as number)) {
      final.set(id, (final.get(id) as number) + 1);
      sobra -= 1;
    }
  }
  excluidos.forEach((id) => final.set(id, 0));
  return final;
}

export interface DeficitTIC {
  valor: number;
  calculado: boolean;
  /** Força de trabalho inclui comissionados e terceirizados; quadro é só o permanente. */
  base: 'quadro' | 'forca';
}

/** Déficit de TIC do Relatório de Gestão: o declarado ou, na falta, necessários menos quadro (cálculo). */
export function deficitTIC(t: Tribunal): DeficitTIC | null {
  const v = t.ticRelatorioGestao?.valor;
  if (!v) return null;
  if (v.deficit != null) return { valor: v.deficit, calculado: false, base: 'quadro' };
  const quadro = v.quadroTIC ?? v.servidoresTIC;
  if (v.necessarios != null && quadro != null) {
    return { valor: v.necessarios - quadro, calculado: true, base: 'quadro' };
  }
  if (v.forcaTrabalhoMinima != null && v.forcaTrabalhoTotal != null) {
    return { valor: v.forcaTrabalhoMinima - v.forcaTrabalhoTotal, calculado: true, base: 'forca' };
  }
  return null;
}

export interface ValorTIC {
  valor: number;
  /** Rótulo curto da base quando não é o quadro permanente de TIC. */
  base: string | null;
}

/**
 * Pessoal de TIC para a tabela, só com dados publicados em 2026: Relatório de Gestão 2025 (servidores, depois força
 * de trabalho) e, por último, Analistas de TI ocupados de outra fonte oficial.
 */
export function pessoalTIC(t: Tribunal): { servidores: ValorTIC | null; minimo: ValorTIC | null; vagos: ValorTIC | null } {
  const v = t.ticRelatorioGestao?.valor;
  let servidores: ValorTIC | null = null;
  if (v?.quadroTIC != null) servidores = { valor: v.quadroTIC, base: null };
  else if (v?.servidoresTIC != null) servidores = { valor: v.servidoresTIC, base: null };
  else if (v?.forcaTrabalhoTotal != null) servidores = { valor: v.forcaTrabalhoTotal, base: 'força de trabalho' };
  else if (t.quadroOcupadoTI.valor !== null) servidores = { valor: t.quadroOcupadoTI.valor, base: 'só Analistas TI' };
  let minimo: ValorTIC | null = null;
  if (v?.necessarios != null) minimo = { valor: v.necessarios, base: null };
  else if (v?.forcaTrabalhoMinima != null) minimo = { valor: v.forcaTrabalhoMinima, base: 'força de trabalho' };
  const vagos: ValorTIC | null = v?.vagosTIC != null ? { valor: v.vagosTIC, base: null } : null;
  return { servidores, minimo, vagos };
}

export function formatNum(v: number | null, casas = 1): string {
  if (v === null || Number.isNaN(v)) return '—';
  return v.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas });
}

export function formatPct(v: number | null, casas = 0): string {
  if (v === null || Number.isNaN(v)) return '—';
  return `${(v * 100).toLocaleString('pt-BR', { maximumFractionDigits: casas })}%`;
}
