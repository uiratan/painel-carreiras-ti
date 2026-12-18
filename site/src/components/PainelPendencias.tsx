import { useState } from 'react';
import type { CarreiraId, Pendencia } from '../lib/types';
import { LABELS_CARREIRA } from '../lib/calculo';

interface Props {
  pendencias: Pendencia[];
  compacto?: boolean;
  onVerTodas?: () => void;
}

const LABELS_TIPO_PEND: Record<Pendencia['tipo'], string> = {
  fato_futuro: 'Fato futuro',
  fonte_primaria: 'Fonte primária',
  variavel: 'Parcela variável',
  nao_lido: 'Não lido',
};

export function PainelPendencias({ pendencias, compacto = false, onVerTodas }: Props) {
  const [carreiraFiltro, setCarreiraFiltro] = useState<string>('todas');
  const [tipoFiltro, setTipoFiltro] = useState<string>('todos');

  const abertas = pendencias.filter((p) => !p.resolvida);

  const filtradas = abertas.filter((p) => {
    if (carreiraFiltro !== 'todas' && p.carreira !== carreiraFiltro) return false;
    if (tipoFiltro !== 'todos' && p.tipo !== tipoFiltro) return false;
    return true;
  });

  const exibidas = compacto ? abertas.filter((p) => p.prioridade === 'alta').slice(0, 6) : filtradas;

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            {compacto ? `Pendências prioritárias (${abertas.length} abertas no total)` : `Painel de pendências (${filtradas.length} abertas)`}
          </h2>
          <p className="card-subtitle">
            O que ainda falta confirmar em diário oficial, prêmio variável de ingresso ou fato futuro — visível para não mascarar valores incompletos.
          </p>
        </div>

        {compacto && onVerTodas ? (
          <button type="button" className="btn-secondary" onClick={onVerTodas}>
            Abrir todas as pendências ({abertas.length})
          </button>
        ) : (
          <div className="filters-row">
            <select
              className="filter-input"
              value={carreiraFiltro}
              onChange={(e) => setCarreiraFiltro(e.target.value)}
            >
              <option value="todas">Todas as carreiras</option>
              {(Object.keys(LABELS_CARREIRA) as CarreiraId[]).map((k) => (
                <option key={k} value={k}>
                  {LABELS_CARREIRA[k]}
                </option>
              ))}
            </select>
            <select
              className="filter-input"
              value={tipoFiltro}
              onChange={(e) => setTipoFiltro(e.target.value)}
            >
              <option value="todos">Todos os tipos</option>
              <option value="fato_futuro">Fato futuro</option>
              <option value="fonte_primaria">Fonte primária</option>
              <option value="variavel">Parcela variável</option>
              <option value="nao_lido">Não lido</option>
            </select>
          </div>
        )}
      </div>

      <div className="pend-grid">
        {exibidas.map((p) => (
          <article key={p.id} className={`pend-item prio-${p.prioridade}`}>
            <div className="pend-head">
              <strong>{p.orgao}</strong>
              <div className="meta-badges">
                <span className="badge badge-carreira">{LABELS_CARREIRA[p.carreira]}</span>
                <span className={`badge ${p.tipo === 'fato_futuro' ? 'badge-lei' : 'badge-compilacao'}`}>
                  {LABELS_TIPO_PEND[p.tipo]}
                </span>
              </div>
            </div>
            <p className="pend-desc">{p.descricao}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
