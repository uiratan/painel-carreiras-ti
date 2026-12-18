import { useMemo } from 'react';
import type { Concurso, ResultadoCalculo } from '../lib/types';
import { dataReferenciaConcurso, formatBRL, formatData, hojeISO, SITUACOES_ATIVAS } from '../lib/calculo';
import { motivosConcurso } from '../lib/frescor';
import { SeloReconferir, SeloSituacao, SeloTipoTI } from './Badges';

interface Props {
  concursos: Concurso[];
  resultadosPorCargo: Map<string, ResultadoCalculo>;
  criterioMinimo: number;
  onAbrirCargo: (cargoId: string) => void;
}

interface Linha {
  concurso: Concurso;
  resultado: ResultadoCalculo | undefined;
  ref: { data: string; futura: boolean } | null;
}

function ordemLinha(a: Linha, b: Linha): number {
  const grupo = (l: Linha) => (l.ref === null ? 2 : l.ref.futura ? 0 : 1);
  const ga = grupo(a);
  const gb = grupo(b);
  if (ga !== gb) return ga - gb;
  if (a.ref && b.ref) {
    return ga === 0 ? a.ref.data.localeCompare(b.ref.data) : b.ref.data.localeCompare(a.ref.data);
  }
  return a.concurso.orgao.localeCompare(b.concurso.orgao, 'pt-BR');
}

export function PainelOportunidades({ concursos, resultadosPorCargo, criterioMinimo, onAbrirCargo }: Props) {
  const hoje = hojeISO();
  const linhas = useMemo<Linha[]>(
    () =>
      concursos
        .filter((c) => SITUACOES_ATIVAS.includes(c.situacao))
        .map((c) => ({
          concurso: c,
          resultado: c.cargoId ? resultadosPorCargo.get(c.cargoId) : undefined,
          ref: dataReferenciaConcurso(c, hoje),
        }))
        .sort(ordemLinha),
    [concursos, resultadosPorCargo, hoje]
  );

  const contagem = (s: Concurso['situacao']) => linhas.filter((l) => l.concurso.situacao === s).length;
  const passam = linhas.filter((l) => l.resultado?.passaNoTotal).length;

  return (
    <>
      <div className="kpis">
        <div className="kpi-card">
          <div className="kpi-label">Inscrições abertas</div>
          <div className="kpi-value">{contagem('aberto')}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Em andamento</div>
          <div className="kpi-value">{contagem('em_andamento')}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Autorizados / previstos</div>
          <div className="kpi-value">{contagem('autorizado') + contagem('previsto')}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Passam no corte (total)</div>
          <div className="kpi-value">
            {passam} / {linhas.length}
          </div>
          <div className="kpi-note">Total bruto com perfil ≥ {formatBRL(criterioMinimo)}</div>
        </div>
      </div>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Oportunidades ({linhas.length})</h2>
            <p className="card-subtitle">
              Concursos abertos, em andamento, autorizados e previstos, da data mais próxima (fim da inscrição ou prova) para a
              mais distante; sem data ficam no fim. "A reconferir" marca prazo vencido ou conferência antiga (passe o mouse
              para ver o motivo). Clique para abrir o detalhe do cargo.
            </p>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Órgão e cargo</th>
                <th>Situação</th>
                <th>Inscrição até / Prova</th>
                <th>Banca</th>
                <th className="num">Vagas TI</th>
                <th className="num">Ingresso</th>
                <th className="num">Total com perfil</th>
                <th>Corte</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map(({ concurso: conc, resultado: r, ref }) => {
                const cargo = r?.cargo;
                const clicavel = Boolean(cargo);
                const abrir = () => cargo && onAbrirCargo(cargo.id);
                return (
                  <tr
                    key={conc.id}
                    className={`row-main ${clicavel ? '' : 'row-inerte'}`}
                    tabIndex={clicavel ? 0 : undefined}
                    onClick={abrir}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') abrir();
                    }}
                  >
                    <td>
                      <div className="orgao-cell">
                        <span className="orgao-name">
                          {cargo?.orgao ?? conc.orgao}
                          {cargo?.uf ? ` (${cargo.uf})` : ''}
                        </span>
                        <span className="cargo-desc">{cargo ? cargo.cargo : 'Cargo não vinculado'}</span>
                        <span className="cargo-desc">{conc.edital}</span>
                        {cargo && (
                          <div className="meta-badges">
                            <SeloTipoTI tipo={cargo.tipoTI} />
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="meta-badges">
                        <SeloSituacao situacao={conc.situacao} />
                        <SeloReconferir motivos={motivosConcurso(conc, hoje)} />
                      </div>
                      <span className="cargo-desc">Conferido em {formatData(conc.verificadoEm)}</span>
                    </td>
                    <td className="data-cell">
                      <div className={ref?.futura && ref.data === conc.inscricaoFim ? 'data-destaque' : undefined}>
                        {conc.inscricaoFim ? `Inscrição: ${formatData(conc.inscricaoFim)}` : ''}
                      </div>
                      <div className={ref?.futura && ref.data === conc.dataProva ? 'data-destaque' : undefined}>
                        {conc.dataProva ? `Prova: ${formatData(conc.dataProva)}` : ''}
                      </div>
                      {!conc.inscricaoFim && !conc.dataProva && <span className="muted">Sem data</span>}
                    </td>
                    <td>{conc.banca ?? <span className="muted">—</span>}</td>
                    <td className="num">{conc.vagasTI ?? <span className="muted">—</span>}</td>
                    <td className="num">
                      {!r || r.cargo.ingresso === null ? <span className="muted">—</span> : formatBRL(r.ingresso)}
                    </td>
                    <td className="num">
                      {!r || r.cargo.ingresso === null ? (
                        <span className="muted">—</span>
                      ) : (
                        <strong>{formatBRL(r.totalComAuxilios)}</strong>
                      )}
                    </td>
                    <td>
                      {!r || r.cargo.ingresso === null ? (
                        <span className="muted">Sem tabela</span>
                      ) : (
                        <span className={`badge ${r.passaNoTotal ? 'badge-passa' : 'badge-nao-passa'}`}>
                          {r.passaNoTotal ? 'Passa' : 'Abaixo'}
                          {r.passaNoTotal && !r.passaNoCargo ? ' (só no total)' : ''}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
