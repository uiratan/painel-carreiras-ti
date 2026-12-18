import type { ResultadoCalculo } from '../lib/types';
import { formatBRL, LABELS_CARREIRA } from '../lib/calculo';
import { SeloSituacao, SeloTipoTI } from './Badges';

export type OrdenacaoCargos = 'total' | 'ingresso' | 'topo' | 'orgao';

interface Props {
  resultados: ResultadoCalculo[];
  criterioMinimo: number;
  ordenacao: OrdenacaoCargos;
  onOrdenar: (o: OrdenacaoCargos) => void;
  onAbrirCargo: (cargoId: string) => void;
}

function Cabecalho({
  campo,
  rotulo,
  ordenacao,
  onOrdenar,
  num,
}: {
  campo: OrdenacaoCargos;
  rotulo: string;
  ordenacao: OrdenacaoCargos;
  onOrdenar: (o: OrdenacaoCargos) => void;
  num?: boolean;
}) {
  const ativo = ordenacao === campo;
  return (
    <th className={num ? 'num' : undefined} aria-sort={ativo ? (campo === 'orgao' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className={`th-sort ${ativo ? 'active' : ''}`} onClick={() => onOrdenar(campo)}>
        {rotulo}
        <span aria-hidden="true">{ativo ? (campo === 'orgao' ? ' ▲' : ' ▼') : ' ↕'}</span>
      </button>
    </th>
  );
}

export function TabelaCargos({ resultados, criterioMinimo, ordenacao, onOrdenar, onAbrirCargo }: Props) {
  const corteK = `${(criterioMinimo / 1000).toFixed(0)}k`;
  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Cargos ({resultados.length})</h2>
          <p className="card-subtitle">
            Clique no cabeçalho para ordenar e na linha para abrir o detalhe (lei, componentes, auxílios, concursos e pendências).
          </p>
        </div>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <Cabecalho campo="orgao" rotulo="Órgão e cargo" ordenacao={ordenacao} onOrdenar={onOrdenar} />
              <Cabecalho campo="ingresso" rotulo="Ingresso" ordenacao={ordenacao} onOrdenar={onOrdenar} num />
              <Cabecalho campo="total" rotulo="Total bruto" ordenacao={ordenacao} onOrdenar={onOrdenar} num />
              <Cabecalho campo="topo" rotulo="Topo" ordenacao={ordenacao} onOrdenar={onOrdenar} num />
              <th>Situação</th>
            </tr>
          </thead>
          <tbody>
            {resultados.map((r) => {
              const c = r.cargo;
              return (
                <tr
                  key={c.id}
                  className="row-main"
                  tabIndex={0}
                  onClick={() => onAbrirCargo(c.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onAbrirCargo(c.id);
                  }}
                >
                  <td>
                    <div className="orgao-cell">
                      <span className="orgao-name">
                        {c.orgao}
                        {c.uf ? ` (${c.uf})` : ''}
                      </span>
                      <span className="cargo-desc">{c.cargo}</span>
                      <div className="meta-badges">
                        <span className="badge badge-carreira">{LABELS_CARREIRA[c.carreira]}</span>
                        <SeloTipoTI tipo={c.tipoTI} />
                      </div>
                    </div>
                  </td>
                  <td className="num">
                    {c.ingresso === null ? (
                      <span className="muted">Sem tabela</span>
                    ) : (
                      <div>
                        <strong>{formatBRL(r.ingresso)}</strong>
                        <div>
                          <span className={`badge ${r.passaNoCargo ? 'badge-passa' : 'badge-nao-passa'}`}>
                            {r.passaNoCargo ? `≥ ${corteK}` : `< ${corteK}`}
                          </span>
                        </div>
                      </div>
                    )}
                  </td>
                  <td className="num">
                    {c.ingresso === null ? (
                      <span className="muted">—</span>
                    ) : (
                      <div>
                        <strong>{formatBRL(r.totalComAuxilios)}</strong>
                        <div>
                          <span className={`badge ${r.passaNoTotal ? 'badge-passa' : 'badge-nao-passa'}`}>
                            {r.passaNoTotal ? `≥ ${corteK}` : `< ${corteK}`}
                          </span>
                        </div>
                      </div>
                    )}
                  </td>
                  <td className="num">
                    {c.topo === null ? (
                      <span className="muted">—</span>
                    ) : (
                      <div>
                        <strong>{formatBRL(c.topo)}</strong>
                        {c.evolucao?.anosMinimosTopo !== null && c.evolucao?.anosMinimosTopo !== undefined && (
                          <div className="topo-meta">{c.evolucao.anosMinimosTopo} anos</div>
                        )}
                      </div>
                    )}
                  </td>
                  <td>
                    <SeloSituacao situacao={r.situacao} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
