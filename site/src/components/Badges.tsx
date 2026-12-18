import type { GrauFonte, Regime, SituacaoConcurso, TipoTI } from '../lib/types';
import { LABELS_FONTE, LABELS_REGIME, LABELS_SITUACAO, LABELS_TIPO_TI } from '../lib/calculo';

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

export function SeloSituacao({ situacao }: { situacao: SituacaoConcurso }) {
  const isAtivo =
    situacao === 'aberto' ||
    situacao === 'em_andamento' ||
    situacao === 'autorizado' ||
    situacao === 'previsto';
  return (
    <span className={`badge ${isAtivo ? 'badge-edital' : 'badge-carreira'}`}>
      {LABELS_SITUACAO[situacao]}
    </span>
  );
}
