import { useMemo, useState } from 'react';
import type { Cargo, CarreiraId, Pendencia } from '../lib/types';
import { formatData, LABELS_CARREIRA } from '../lib/calculo';
import { motivosPendencia } from '../lib/frescor';
import { SeloPendencia, SeloReconferir } from './Badges';

interface Props {
  pendencias: Pendencia[];
  cargos: Cargo[];
  onAbrirCargo: (cargoId: string) => void;
}

const ORDEM_PRIORIDADE: Record<Pendencia['prioridade'], number> = { alta: 0, media: 1, baixa: 2 };

interface Grupo {
  chave: string;
  cargo: Cargo | null;
  itens: Pendencia[];
}

export function PainelPendencias({ pendencias, cargos, onAbrirCargo }: Props) {
  const [carreiraFiltro, setCarreiraFiltro] = useState<string>('todas');
  const [tipoFiltro, setTipoFiltro] = useState<string>('todos');
  const [soVencidas, setSoVencidas] = useState(false);

  const cargosPorId = useMemo(() => new Map(cargos.map((c) => [c.id, c])), [cargos]);

  const filtradas = pendencias.filter((p) => {
    if (p.resolvida) return false;
    if (carreiraFiltro !== 'todas' && p.carreira !== carreiraFiltro) return false;
    if (tipoFiltro !== 'todos' && p.tipo !== tipoFiltro) return false;
    if (soVencidas && motivosPendencia(p).length === 0) return false;
    return true;
  });

  const porCarreira = (Object.keys(LABELS_CARREIRA) as CarreiraId[])
    .map((carreira) => {
      const daCarreira = filtradas.filter((p) => p.carreira === carreira);
      const grupos = new Map<string, Grupo>();
      for (const p of daCarreira) {
        const cargo = p.cargoId ? cargosPorId.get(p.cargoId) ?? null : null;
        const chave = cargo ? cargo.id : '__carreira__';
        const g = grupos.get(chave) ?? { chave, cargo, itens: [] };
        g.itens.push(p);
        grupos.set(chave, g);
      }
      const lista = Array.from(grupos.values())
        .map((g) => ({ ...g, itens: g.itens.sort((a, b) => ORDEM_PRIORIDADE[a.prioridade] - ORDEM_PRIORIDADE[b.prioridade]) }))
        .sort((a, b) => {
          if (!a.cargo) return -1;
          if (!b.cargo) return 1;
          return a.cargo.orgao.localeCompare(b.cargo.orgao, 'pt-BR');
        });
      return { carreira, total: daCarreira.length, grupos: lista };
    })
    .filter((c) => c.total > 0);

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Pendências abertas ({filtradas.length})</h2>
          <p className="card-subtitle">
            O que ainda falta confirmar em diário oficial, parcela variável ou fato futuro, agrupado por carreira e cargo.
          </p>
        </div>
        <div className="filters-row">
          <select className="filter-input" value={carreiraFiltro} onChange={(e) => setCarreiraFiltro(e.target.value)}>
            <option value="todas">Todas as carreiras</option>
            {(Object.keys(LABELS_CARREIRA) as CarreiraId[]).map((k) => (
              <option key={k} value={k}>
                {LABELS_CARREIRA[k]}
              </option>
            ))}
          </select>
          <select className="filter-input" value={tipoFiltro} onChange={(e) => setTipoFiltro(e.target.value)}>
            <option value="todos">Todos os tipos</option>
            <option value="fato_futuro">Fato futuro</option>
            <option value="fonte_primaria">Fonte primária</option>
            <option value="variavel">Parcela variável</option>
            <option value="nao_lido">Não lido</option>
          </select>
          <label className={`toggle-chip ${soVencidas ? 'checked' : ''}`}>
            <input type="checkbox" checked={soVencidas} onChange={(e) => setSoVencidas(e.target.checked)} />
            Só vencidas
          </label>
        </div>
      </div>

      {porCarreira.length === 0 && <p className="muted">Nenhuma pendência aberta com os filtros atuais.</p>}

      {porCarreira.map(({ carreira, total, grupos }) => (
        <div key={carreira} className="pend-carreira">
          <h3 className="pend-carreira-titulo">
            {LABELS_CARREIRA[carreira]} <span className="muted">({total})</span>
          </h3>
          {grupos.map((g) => (
            <div key={g.chave} className="pend-grupo">
              <div className="pend-grupo-titulo">
                {g.cargo ? (
                  <button type="button" className="link-btn" onClick={() => onAbrirCargo(g.cargo!.id)}>
                    {g.cargo.orgao}
                    {g.cargo.uf ? ` (${g.cargo.uf})` : ''} · {g.cargo.cargo}
                  </button>
                ) : (
                  <strong>Carreira inteira</strong>
                )}
              </div>
              <div className="pend-grid">
                {g.itens.map((p) => (
                  <article key={p.id} className={`pend-item prio-${p.prioridade}`}>
                    <div className="pend-head">
                      <strong>{p.orgao}</strong>
                      <div className="meta-badges">
                        <SeloPendencia tipo={p.tipo} />
                        <SeloReconferir motivos={motivosPendencia(p)} />
                      </div>
                    </div>
                    <p className="pend-desc">{p.descricao}</p>
                    <p className="muted">Conferida em {formatData(p.verificadoEm)}</p>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}
