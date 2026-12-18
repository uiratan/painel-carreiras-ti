import type { Cargo, Concurso, Perfil, ResultadoCalculo, SituacaoConcurso } from './types';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export const PRIORIDADE_SITUACAO: SituacaoConcurso[] = [
  'aberto',
  'em_andamento',
  'autorizado',
  'previsto',
  'suspenso',
  'homologado',
  'sem_previsao',
];

export const SITUACOES_ATIVAS: SituacaoConcurso[] = ['aberto', 'em_andamento', 'autorizado', 'previsto'];

function dataMaisRecente(c: Concurso): string {
  return [c.inscricaoFim, c.dataProva, c.validadeAte].filter((d): d is string => Boolean(d)).sort().pop() ?? '';
}

/** Concursos do cargo, do mais prioritário (aberto) ao menos, e do mais recente ao mais antigo na mesma situação. */
export function concursosDoCargo(cargoId: string, concursos: Concurso[]): Concurso[] {
  return concursos
    .filter((c) => c.cargoId === cargoId)
    .sort((a, b) => {
      const pa = PRIORIDADE_SITUACAO.indexOf(a.situacao);
      const pb = PRIORIDADE_SITUACAO.indexOf(b.situacao);
      if (pa !== pb) return pa - pb;
      return dataMaisRecente(b).localeCompare(dataMaisRecente(a));
    });
}

export function situacaoDoCargo(cargoId: string, concursos: Concurso[]): SituacaoConcurso {
  return concursosDoCargo(cargoId, concursos)[0]?.situacao ?? 'sem_previsao';
}

export function hojeISO(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** Data de referência para ordenar: a mais próxima ainda futura; se todas passaram, a última passada. */
export function dataReferenciaConcurso(c: Concurso, hoje = hojeISO()): { data: string; futura: boolean } | null {
  const datas = [c.inscricaoFim, c.dataProva].filter((d): d is string => Boolean(d)).sort();
  if (datas.length === 0) return null;
  const futura = datas.find((d) => d >= hoje);
  return futura ? { data: futura, futura: true } : { data: datas[datas.length - 1], futura: false };
}

export function formatData(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [a, m, d] = iso.split('-');
  if (d) return `${d}/${m}/${a}`;
  if (m) return `${m}/${a}`;
  return a;
}

export function calcularAdicional(
  cargo: Cargo,
  perfil: Perfil,
  incluirRessalvas: boolean
): { valor: number; excluidoPorRegra: boolean; ressalva?: string } {
  const reg = cargo.adicionais;
  if (!reg || reg.tipo === 'nenhum') {
    return { valor: 0, excluidoPorRegra: false, ressalva: reg?.ressalva };
  }

  if (reg.ignoraTituloAnteriorIngresso && !incluirRessalvas) {
    return {
      valor: 0,
      excluidoPorRegra: true,
      ressalva: reg.ressalva,
    };
  }

  if (reg.tipo === 'multiplo_vr') {
    const vr = reg.valorReferencia ?? 0;
    let valorTotal = 0;

    if (perfil.doutorado && reg.doutoradoVR) {
      valorTotal += round2(reg.doutoradoVR * vr);
    } else if (perfil.mestrado && reg.mestradoVR) {
      valorTotal += round2(reg.mestradoVR * vr);
    } else if (perfil.especializacoes > 0 && reg.especializacaoVR) {
      valorTotal += round2(reg.especializacaoVR * vr);
    }

    if (reg.capacitacaoVRPor120h && reg.capacitacaoMaxAcoes) {
      const acoes = Math.min(Math.max(0, perfil.cursos120h), reg.capacitacaoMaxAcoes);
      valorTotal += round2(acoes * reg.capacitacaoVRPor120h * vr);
    }

    if (reg.certificacaoVR && reg.certificacaoMax) {
      const certs = Math.min(Math.max(0, perfil.certificacoes), reg.certificacaoMax);
      valorTotal += round2(certs * round2(reg.certificacaoVR * vr));
    }

    return {
      valor: round2(valorTotal),
      excluidoPorRegra: false,
      ressalva: reg.ressalva,
    };
  }

  if (reg.tipo === 'pontos') {
    const base = reg.base ?? 0;
    const pctPorPonto = reg.pctPorPonto ?? 5;
    let pts = reg.graduacao1Pontos ?? 0;

    if (perfil.doutorado && reg.doutoradoPontos) {
      pts += reg.doutoradoPontos;
    }
    if (perfil.mestrado && reg.mestradoPontos) {
      pts += reg.mestradoPontos;
    }
    if (perfil.especializacoes >= 1 && reg.especializacao1Pontos) {
      pts += reg.especializacao1Pontos;
    }
    if (perfil.especializacoes >= 2) {
      pts += 0.6;
    }

    const pctBruto = pts * pctPorPonto;
    const pct = reg.tetoPct ? Math.min(pctBruto, reg.tetoPct) : pctBruto;
    return {
      valor: round2((base * pct) / 100),
      excluidoPorRegra: false,
      ressalva: reg.ressalva,
    };
  }

  if (reg.tipo === 'percentual_base') {
    const base = reg.base ?? 0;
    let pctTitulos = 0;

    if (reg.acumulativoTitulos) {
      if (perfil.doutorado && reg.doutoradoPct) pctTitulos += reg.doutoradoPct;
      if (perfil.mestrado && reg.mestradoPct) pctTitulos += reg.mestradoPct;
      if (perfil.especializacoes > 0 && reg.especializacaoPct) {
        const espCount = reg.especializacaoMax
          ? Math.min(perfil.especializacoes, reg.especializacaoMax)
          : 1;
        pctTitulos += espCount * reg.especializacaoPct;
      }
    } else {
      if (perfil.doutorado && reg.doutoradoPct) {
        pctTitulos = reg.doutoradoPct;
      } else if (perfil.mestrado && reg.mestradoPct) {
        pctTitulos = reg.mestradoPct;
      } else if (perfil.especializacoes > 0 && reg.especializacaoPct) {
        pctTitulos = reg.especializacaoPct;
      }
    }

    let pctCursos = 0;
    // TCU treinamento tem limite de 1 ação/ano (não entra no ingresso); Senado entra normalmente
    const permiteTreinamentoIngresso = cargo.id !== 'tcu-auditor-ti';
    if (permiteTreinamentoIngresso && reg.treinamento60hPct && reg.treinamento60hMax) {
      const qtd = Math.min(Math.max(0, perfil.cursos60h), reg.treinamento60hMax);
      pctCursos += qtd * reg.treinamento60hPct;
    }
    if (reg.treinamento120hPct && reg.treinamento120hMax) {
      const qtd = Math.min(Math.max(0, perfil.cursos120h), reg.treinamento120hMax);
      pctCursos += qtd * reg.treinamento120hPct;
    }
    if (reg.certificacaoPct && reg.certificacaoMax) {
      const certs = Math.min(Math.max(0, perfil.certificacoes), reg.certificacaoMax);
      pctCursos += certs * reg.certificacaoPct;
    }

    const somaPct = pctTitulos + pctCursos;
    const pctFinal = reg.tetoPct ? Math.min(somaPct, reg.tetoPct) : somaPct;

    return {
      valor: round2((base * pctFinal) / 100),
      excluidoPorRegra: false,
      ressalva: reg.ressalva,
    };
  }

  if (reg.tipo === 'valor_fixo') {
    let valor = 0;
    if (perfil.doutorado && reg.doutoradoValor) {
      valor = reg.doutoradoValor;
    } else if (perfil.mestrado && reg.mestradoValor) {
      valor = reg.mestradoValor;
    } else if (perfil.especializacoes > 0 && reg.especializacaoValor) {
      valor = reg.especializacaoValor;
    }
    return {
      valor: round2(valor),
      excluidoPorRegra: false,
      ressalva: reg.ressalva,
    };
  }

  return { valor: 0, excluidoPorRegra: false };
}

export function calcularCargo(
  cargo: Cargo,
  perfil: Perfil,
  incluirRessalvas = false,
  concursos: Concurso[] = []
): ResultadoCalculo {
  const ingresso = cargo.ingresso ?? 0;
  const adicional =
    cargo.ingresso === null
      ? { valor: 0, excluidoPorRegra: false, ressalva: cargo.adicionais?.ressalva }
      : calcularAdicional(cargo, perfil, incluirRessalvas);

  const auxiliosFixos = round2(
    cargo.auxilios
      .filter((a) => a.entraNoTotalPadrao && !a.porFilho && typeof a.valor === 'number')
      .reduce((acc, a) => acc + (a.valor ?? 0), 0)
  );

  const auxiliosFilhos = round2(
    cargo.auxilios
      .filter((a) => a.porFilho && typeof a.valor === 'number')
      .reduce((acc, a) => acc + (a.valor ?? 0) * Math.max(0, perfil.filhos0a6), 0)
  );

  const variaveis = cargo.componentes.filter((c) => c.tipo === 'variavel' || c.tipo === 'condicional');
  const variavelPotencial = round2(
    variaveis.reduce((acc, c) => acc + (typeof c.valor === 'number' ? c.valor : 0), 0)
  );
  const temVariavelSemValor = variaveis.some((c) => c.valor === null);

  const comPerfil = round2(ingresso + adicional.valor);
  const totalComAuxilios = round2(comPerfil + auxiliosFixos + auxiliosFilhos);
  const limite = perfil.criterioMinimo;

  return {
    cargo,
    ingresso,
    adicionalPerfil: adicional.valor,
    comPerfil,
    auxiliosFixos,
    auxiliosFilhos,
    totalComAuxilios,
    variavelPotencial,
    temVariavelSemValor,
    passaNoCargo: cargo.ingresso !== null && ingresso >= limite,
    passaComPerfil: cargo.ingresso !== null && comPerfil >= limite,
    passaNoTotal: cargo.ingresso !== null && totalComAuxilios >= limite,
    ressalvaAdicional: adicional.ressalva,
    adicionalExcluidoPorRegra: adicional.excluidoPorRegra,
    situacao: situacaoDoCargo(cargo.id, concursos),
  };
}

export function formatBRL(valor: number | null): string {
  if (valor === null) return 'Sem tabela';
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export const LABELS_CARREIRA: Record<string, string> = {
  fiscal: 'Fiscal',
  controle: 'Controle',
  tribunais: 'Tribunais',
  legislativa: 'Legislativa',
  financeira: 'Financeira e bancária',
  agencias: 'Agências reguladoras',
};

export const LABELS_TIPO_TI: Record<string, string> = {
  cargo_ti: 'Cargo de TI',
  area_ti: 'Área de TI',
  graduacao_aceita: 'Graduação TI aceita',
  sem_ti_confirmado: 'Sem TI confirmado',
};

export const LABELS_SITUACAO: Record<string, string> = {
  aberto: 'Inscrições abertas',
  em_andamento: 'Em andamento',
  autorizado: 'Autorizado',
  previsto: 'Previsto',
  homologado: 'Homologado / vigente',
  suspenso: 'Suspenso',
  sem_previsao: 'Sem previsão',
};

export const LABELS_FONTE: Record<string, string> = {
  edital: 'Edital',
  lei: 'Lei / Tabela oficial',
  compilacao: 'Compilação (DO não relido)',
  noticia: 'Notícia',
};

export const LABELS_REGIME: Record<string, string> = {
  vencimento_gratificacoes: 'Vencimento + gratificações',
  subsidio: 'Subsídio',
  clt: 'CLT',
};
