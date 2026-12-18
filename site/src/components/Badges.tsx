import type { GrauFonte, Pendencia, Regime, SituacaoConcurso, TipoTI } from '../lib/types';
import { LABELS_FONTE, LABELS_REGIME, LABELS_SITUACAO, LABELS_TIPO_TI, SITUACOES_ATIVAS } from '../lib/calculo';

const LABELS_TIPO_PEND: Record<Pendencia['tipo'], string> = {
  fato_futuro: 'Fato futuro',
  fonte_primaria: 'Fonte primária',
  variavel: 'Parcela variável',
  nao_lido: 'Não lido',
};

export function SeloPendencia({ tipo }: { tipo: Pendencia['tipo'] }) {
  return (
    <span className={`badge ${tipo === 'fato_futuro' ? 'badge-lei' : 'badge-compilacao'}`}>
      {LABELS_TIPO_PEND[tipo]}
    </span>
  );
}

export function SeloFonte({ grau, title }: { grau: GrauFonte; title?: string }) {
  return (
    <span className={`badge badge-${grau}`} title={title ?? LABELS_FONTE[grau]}>
      {LABELS_FONTE[grau]}
    </span>
  );
}

export function SeloTipoTI({ tipo }: { tipo: TipoTI }) {
  const cls =
    tipo === 'cargo_ti'
      ? 'badge-ti-cargo'
      : tipo === 'area_ti'
      ? 'badge-ti-area'
      : tipo === 'graduacao_aceita'
      ? 'badge-ti-grad'
      : 'badge-ti-sem';
  return <span className={`badge ${cls}`}>{LABELS_TIPO_TI[tipo]}</span>;
}

export function SeloRegime({ regime }: { regime: Regime }) {
  return <span className="badge badge-regime">{LABELS_REGIME[regime]}</span>;
}

export function SeloReconferir({ motivos }: { motivos: string[] }) {
  if (!motivos.length) return null;
  return (
    <span className="badge badge-reconferir" title={motivos.join('\n')}>
      A reconferir
    </span>
  );
}

export function SeloSituacao({ situacao }: { situacao: SituacaoConcurso }) {
  const isAtivo = SITUACOES_ATIVAS.includes(situacao);
  return (
    <span className={`badge ${isAtivo ? 'badge-edital' : 'badge-carreira'}`}>
      {LABELS_SITUACAO[situacao]}
    </span>
  );
}
