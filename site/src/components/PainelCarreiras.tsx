import type { Carreira, Concurso } from '../lib/types';
import { LABELS_CARREIRA } from '../lib/calculo';
import { SeloFonte, SeloSituacao } from './Badges';

interface Props {
  carreiras: Carreira[];
  concursos: Concurso[];
  onSelecionarCarreira: (carreiraId: string) => void;
}

export function PainelCarreiras({ carreiras, concursos, onSelecionarCarreira }: Props) {
  return (
    <div>
      <div className="carreiras-grid">
        {carreiras.map((c) => (
          <article key={c.id} className="card" style={{ marginBottom: 0 }}>
            <div className="card-header">
              <h2 className="card-title">{c.nome}</h2>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onSelecionarCarreira(c.id)}
              >
                Filtrar cargos
              </button>
            </div>
            <p style={{ margin: '0 0 10px', fontSize: '0.88rem' }}>{c.resumo}</p>
            <div style={{ marginBottom: 10 }}>
              <strong style={{ fontSize: '0.78rem', textTransform: 'uppercase' }} className="muted">
                Leis de referência
              </strong>
              <ul style={{ margin: '4px 0 0', paddingLeft: 18, fontSize: '0.83rem' }}>
                {c.leisGerais.map((lei, idx) => (
                  <li key={idx}>{lei}</li>
                ))}
              </ul>
            </div>
            <p className="muted" style={{ margin: 0, fontSize: '0.83rem' }}>
              {c.notas}
            </p>
          </article>
        ))}
      </div>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Concursos registrados ({concursos.length})</h2>
            <p className="card-subtitle">
              Concursos abertos, em andamento, autorizados, previstos e vigentes mapeados nos dados.
            </p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Órgão</th>
                <th>Carreira</th>
                <th>Situação</th>
                <th>Edital / Banca</th>
                <th>Prova / Validade</th>
                <th>Fonte</th>
                <th>Notas</th>
              </tr>
            </thead>
            <tbody>
              {concursos.map((conc) => (
                <tr key={conc.id} className="row-main" style={{ cursor: 'default' }}>
                  <td>
                    <strong>{conc.orgao}</strong>
                    {conc.vagasTI !== null && (
                      <div className="cargo-desc">
                        {conc.vagasTI === 0 ? '0 vagas de TI' : `${conc.vagasTI} vagas TI`}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className="badge badge-carreira">{LABELS_CARREIRA[conc.carreira]}</span>
                  </td>
                  <td>
                    <SeloSituacao situacao={conc.situacao} />
                  </td>
                  <td>
                    <div>{conc.edital}</div>
                    {conc.banca && <div className="cargo-desc">Banca: {conc.banca}</div>}
                  </td>
                  <td>
                    {conc.inscricaoFim && <div className="cargo-desc">Inscrição até: {conc.inscricaoFim}</div>}
                    {conc.dataProva && <div>Prova: {conc.dataProva}</div>}
                    {conc.validadeAte && <div className="cargo-desc">Validade: {conc.validadeAte}</div>}
                  </td>
                  <td>
                    <SeloFonte grau={conc.fonteGrau} />
                  </td>
                  <td style={{ maxWidth: 320, fontSize: '0.82rem' }} className="muted">
                    {conc.notas}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
