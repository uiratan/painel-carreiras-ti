import type { Carreira, Concurso, ResultadoCalculo } from '../lib/types';
import { formatBRL, formatData } from '../lib/calculo';
import { SeloSituacao } from './Badges';

interface Props {
  carreiras: Carreira[];
  resultados: ResultadoCalculo[];
  concursos: Concurso[];
  onSelecionarCarreira: (carreiraId: string) => void;
  onAbrirCargo: (cargoId: string) => void;
}

export function PainelCarreiras({ carreiras, resultados, concursos, onSelecionarCarreira, onAbrirCargo }: Props) {
  return (
    <div className="carreiras-grid">
      {carreiras.map((car) => {
        const cargos = resultados
          .filter((r) => r.cargo.carreira === car.id)
          .sort((a, b) => (b.cargo.ingresso ?? -1) - (a.cargo.ingresso ?? -1));
        const vigentes = concursos.filter((c) => c.carreira === car.id && c.situacao === 'homologado');

        return (
          <article key={car.id} className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h2 className="card-title">{car.nome}</h2>
              <button type="button" className="btn-secondary" onClick={() => onSelecionarCarreira(car.id)}>
                Ver na remuneração
              </button>
            </div>
            <p style={{ margin: '0 0 10px', fontSize: '0.88rem' }}>{car.resumo}</p>

            <div className="carreira-bloco">
              <h4>Leis de referência</h4>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.83rem' }}>
                {car.leisGerais.map((lei, idx) => (
                  <li key={idx}>{lei}</li>
                ))}
              </ul>
            </div>

            <div className="carreira-bloco">
              <h4>Cargos ({cargos.length})</h4>
              <ul className="carreira-cargos">
                {cargos.map((r) => (
                  <li key={r.cargo.id}>
                    <button type="button" className="link-btn" onClick={() => onAbrirCargo(r.cargo.id)}>
                      {r.cargo.orgao}
                      {r.cargo.uf ? ` (${r.cargo.uf})` : ''} · <span className="muted">{r.cargo.cargo}</span>
                    </button>
                    <span className="carreira-valores">
                      {formatBRL(r.cargo.ingresso)}
                      {r.cargo.topo !== null && <span className="muted"> → {formatBRL(r.cargo.topo)}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="carreira-bloco">
              <h4>Concursos homologados / vigentes ({vigentes.length})</h4>
              {vigentes.length === 0 ? (
                <p className="muted" style={{ margin: 0, fontSize: '0.83rem' }}>
                  Nenhum concurso vigente registrado.
                </p>
              ) : (
                <ul className="carreira-cargos">
                  {vigentes.map((c) => (
                    <li key={c.id}>
                      {c.cargoId ? (
                        <button type="button" className="link-btn" onClick={() => onAbrirCargo(c.cargoId)}>
                          {c.orgao}
                        </button>
                      ) : (
                        <span>{c.orgao}</span>
                      )}
                      <span className="carreira-valores">
                        <SeloSituacao situacao={c.situacao} />
                        {c.validadeAte && <span className="muted"> até {formatData(c.validadeAte)}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {car.notas && (
              <p className="muted" style={{ margin: '10px 0 0', fontSize: '0.83rem' }}>
                {car.notas}
              </p>
            )}
          </article>
        );
      })}
    </div>
  );
}
