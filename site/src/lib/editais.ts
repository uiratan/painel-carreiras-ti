import type { Edital, TemaEdital } from './types';

export type SituacaoEdital = 'inscricoes_em_breve' | 'inscricoes_abertas' | 'inscricoes_encerradas' | 'prova_realizada';

export const LABELS_SITUACAO_EDITAL: Record<SituacaoEdital, string> = {
  inscricoes_em_breve: 'Inscrições em breve',
  inscricoes_abertas: 'Inscrições abertas',
  inscricoes_encerradas: 'Inscrições encerradas',
  prova_realizada: 'Prova realizada',
};

export const LABELS_SELO_EDITAL: Record<string, string> = {
  edital: 'Edital',
  ato_oficial: 'Ato oficial',
  banca: 'Banca',
  noticia: 'Notícia',
  calculo: 'Cálculo',
};

function dataLocal(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d);
}

function inicioDoDia(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function situacaoEdital(e: Edital, hoje: Date = new Date()): SituacaoEdital {
  const h = inicioDoDia(hoje);
  const { inscricaoInicio, inscricaoFim, prova } = e.cronograma;
  if (prova && dataLocal(prova) < h) return 'prova_realizada';
  if (dataLocal(inscricaoInicio) > h) return 'inscricoes_em_breve';
  if (dataLocal(inscricaoFim) >= h) return 'inscricoes_abertas';
  return 'inscricoes_encerradas';
}

export function diasAte(iso: string | null, hoje: Date = new Date()): number | null {
  if (!iso) return null;
  const ms = dataLocal(iso).getTime() - inicioDoDia(hoje).getTime();
  return Math.round(ms / 86_400_000);
}

export function formatData(iso: string | null): string {
  if (!iso) return '—';
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

export interface ValorQuestao {
  /** Fração da nota objetiva que vem das específicas (0 a 1). */
  participacaoEspecificos: number;
  /** Quantas questões gerais equivalem a uma questão específica. */
  especificaEmGerais: number;
}

/**
 * A nota objetiva é a média ponderada das notas (0 a 10) de cada prova, então o valor de uma
 * questão é o peso da prova dividido pelo número de questões dela.
 */
export function valorPorQuestao(e: Edital): ValorQuestao {
  const { gerais, especificos } = e.prova;
  const pesoTotal = gerais.peso + especificos.peso;
  const valorGeral = gerais.peso / pesoTotal / gerais.questoes;
  const valorEspecifica = especificos.peso / pesoTotal / especificos.questoes;
  return {
    participacaoEspecificos: especificos.peso / pesoTotal,
    especificaEmGerais: valorEspecifica / valorGeral,
  };
}

export type ClasseTema = 'comum' | 'parcial' | 'exclusivo';

export interface LinhaMatriz {
  tema: TemaEdital;
  presenca: Record<string, boolean>;
  quantos: number;
  classe: ClasseTema;
}

export function matrizTemas(
  editais: Edital[],
  temas: TemaEdital[],
  parte: keyof Edital['conteudo'] = 'especificos'
): LinhaMatriz[] {
  const n = editais.length;
  return temas
    .map((tema) => {
      const presenca: Record<string, boolean> = {};
      let quantos = 0;
      for (const e of editais) {
        const tem = e.conteudo[parte].includes(tema.id);
        presenca[e.id] = tem;
        if (tem) quantos += 1;
      }
      const classe: ClasseTema = quantos === n ? 'comum' : quantos === 1 ? 'exclusivo' : 'parcial';
      return { tema, presenca, quantos, classe };
    })
    .filter((l) => l.quantos > 0);
}

export const LABELS_CLASSE_TEMA: Record<ClasseTema, string> = {
  comum: 'Comum a todos',
  parcial: 'Em mais de um',
  exclusivo: 'Exclusivo',
};
