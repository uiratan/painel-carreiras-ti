import { Fragment, useState } from 'react';
import type { ResultadoCalculo } from '../lib/types';
import { formatBRL, LABELS_CARREIRA } from '../lib/calculo';
import { SeloFonte, SeloRegime, SeloSituacao, SeloTipoTI } from './Badges';

interface Props {
  resultados: ResultadoCalculo[];
  criterioMinimo: number;
}

export function TabelaCargos({ resultados, criterioMinimo }: Props) {
  const [expandidoId, setExpandidoId] = useState<string | null>(null);

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Detalhamento por cargo ({resultados.length})</h2>
          <p className="card-subtitle">
            Clique em qualquer linha para abrir a lei, a decomposição de parcelas fixas e variáveis, os auxílios e as pendências.
          </p>
        </div>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Órgão e cargo</th>
              <th>Fonte</th>
              <th className="num">Ingresso fixo</th>
              <th className="num">Adic. perfil</th>
              <th className="num">Auxílios</th>
              <th className="num">Total bruto</th>
              <th className="num">Final (topo)</th>
              <th>Variável (fora da soma)</th>
              <th>Situação</th>
            </tr>
          </thead>
          <tbody>
            {resultados.map((r) => {
              const c = r.cargo;
              const isOpen = expandidoId === c.id;
              const auxTotal = r.auxiliosFixos + r.auxiliosFilhos;

              return (
                <Fragment key={c.id}>
                  <tr
                    className={`row-main ${isOpen ? 'expanded' : ''}`}
                    onClick={() => setExpandidoId(isOpen ? null : c.id)}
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
                          <SeloRegime regime={c.regime} />
                        </div>
                      </div>
                    </td>
                    <td>
                      <SeloFonte grau={c.fonte.grau} title={c.fonte.descricao} />
                    </td>
                    <td className="num">
                      {c.ingresso === null ? (
                        <span className="muted">Sem tabela</span>
                      ) : (
                        <div>
                          <strong>{formatBRL(r.ingresso)}</strong>
                          <div>
                            <span className={`badge ${r.passaNoCargo ? 'badge-passa' : 'badge-nao-passa'}`}>
                              {r.passaNoCargo ? '≥ corte' : '< corte'}
                            </span>
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="num">
                      {r.adicionalExcluidoPorRegra ? (
                        <span className="variavel-pill" title={r.ressalvaAdicional}>
                          R$ 0 (vedado)
                        </span>
                      ) : r.adicionalPerfil > 0 ? (
                        <span title={r.ressalvaAdicional}>+{formatBRL(r.adicionalPerfil)}</span>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td className="num">
                      {auxTotal > 0 ? formatBRL(auxTotal) : <span className="muted">—</span>}
                    </td>
                    <td className="num">
                      {c.ingresso === null ? (
                        <span className="muted">—</span>
                      ) : (
                        <div>
                          <strong>{formatBRL(r.totalComAuxilios)}</strong>
                          <div>
                            <span className={`badge ${r.passaNoTotal ? 'badge-passa' : 'badge-nao-passa'}`}>
                              {r.passaNoTotal ? `≥ ${(criterioMinimo / 1000).toFixed(0)}k` : `< ${(criterioMinimo / 1000).toFixed(0)}k`}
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
                          <div className="topo-meta">
                            {c.ingresso !== null && c.ingresso > 0 && c.topo > c.ingresso
                              ? `+${Math.round(((c.topo - c.ingresso) / c.ingresso) * 100)}%`
                              : null}
                            {c.evolucao?.anosMinimosTopo !== null && c.evolucao?.anosMinimosTopo !== undefined
                              ? `${c.ingresso !== null && c.ingresso > 0 && c.topo > c.ingresso ? ' · ' : ''}${c.evolucao.anosMinimosTopo} anos`
                              : null}
                          </div>
                        </div>
                      )}
                    </td>
                    <td>
                      {r.variavelPotencial > 0 ? (
                        <span className="variavel-pill">+{formatBRL(r.variavelPotencial)}</span>
                      ) : r.temVariavelSemValor ? (
                        <span className="variavel-pill">não fechado</span>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td>
                      <SeloSituacao situacao={c.situacaoConcurso} />
                    </td>
                  </tr>

                  {isOpen && (
                    <tr className="detail-row">
                      <td colSpan={9}>
                        <div className="detail-grid">
                          <div className="detail-box">
                            <h4>Lei e estrutura</h4>
                            <p style={{ margin: '0 0 8px', fontSize: '0.85rem' }}>
                              <strong>Lei:</strong> {c.lei}
                            </p>
                            <p style={{ margin: '0 0 8px', fontSize: '0.85rem' }}>
                              <strong>Jornada:</strong> {c.jornadaHoras ? `${c.jornadaHoras}h` : 'Não informada'}
                              {c.topo ? ` · Final (topo): ${formatBRL(c.topo)}` : ''}
                            </p>
                            {c.evolucao?.vigenciaTabela && (
                              <p style={{ margin: '0 0 8px', fontSize: '0.84rem' }}>
                                <strong>Vigência da tabela:</strong> {c.evolucao.vigenciaTabela}
                              </p>
                            )}
                            <p style={{ margin: 0, fontSize: '0.84rem' }} className="muted">
                              <strong>Fonte ({c.fonte.dataLeitura}):</strong> {c.fonte.descricao}
                              {c.fonte.url && (
                                <>
                                  {' '}
                                  <a href={c.fonte.url} target="_blank" rel="noreferrer">
                                    Abrir fonte
                                  </a>
                                </>
                              )}
                            </p>
                          </div>

                          {(c.evolucao || c.topo !== null) && (
                            <div className="detail-box">
                              <h4>Evolução na carreira</h4>
                              <ul className="detail-list" style={{ marginBottom: 8 }}>
                                <li>
                                  <span>Inicial ({c.evolucao?.padraoInicial ?? 'ingresso'})</span>
                                  <strong>{formatBRL(c.ingresso)}</strong>
                                </li>
                                <li>
                                  <span>Final ({c.evolucao?.padraoFinal ?? 'topo'})</span>
                                  <strong>{formatBRL(c.topo)}</strong>
                                </li>
                                {c.ingresso !== null && c.topo !== null && c.ingresso > 0 && c.topo > c.ingresso && (
                                  <li>
                                    <span>Amplitude da carreira</span>
                                    <strong>
                                      +{formatBRL(c.topo - c.ingresso)} (+{Math.round(((c.topo - c.ingresso) / c.ingresso) * 100)}%)
                                    </strong>
                                  </li>
                                )}
                                {c.evolucao?.anosMinimosTopo !== null && c.evolucao?.anosMinimosTopo !== undefined && (
                                  <li>
                                    <span>Tempo mínimo até o topo</span>
                                    <strong>{c.evolucao.anosMinimosTopo} anos</strong>
                                  </li>
                                )}
                              </ul>
                              {c.evolucao?.estrutura && (
                                <p style={{ margin: '0 0 6px', fontSize: '0.83rem' }}>
                                  <strong>Estrutura:</strong> {c.evolucao.estrutura}
                                  {c.evolucao.intersticio ? ` · Interstício: ${c.evolucao.intersticio}` : ''}
                                </p>
                              )}
                              {c.evolucao?.regras && (
                                <p style={{ margin: '0 0 6px', fontSize: '0.83rem' }}>
                                  <strong>Como evolui:</strong> {c.evolucao.regras}
                                </p>
                              )}
                              {c.evolucao?.mestradoImpacto && (
                                <p style={{ margin: 0, fontSize: '0.82rem' }} className="muted">
                                  <strong>Mestrado / qualificação:</strong> {c.evolucao.mestradoImpacto}
                                </p>
                              )}
                            </div>
                          )}

                          <div className="detail-box">
                            <h4>Componentes da remuneração</h4>
                            {c.componentes.length === 0 ? (
                              <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>
                                Tabela vigente não localizada.
                              </p>
                            ) : (
                              <ul className="detail-list">
                                {c.componentes.map((comp, idx) => (
                                  <li key={idx}>
                                    <span>
                                      {comp.nome}{' '}
                                      {comp.tipo !== 'fixo' && (
                                        <span className="variavel-pill">{comp.tipo}</span>
                                      )}
                                    </span>
                                    <strong>{comp.valor !== null ? formatBRL(comp.valor) : 'a fechar'}</strong>
                                  </li>
                                ))}
                              </ul>
                            )}
                            {r.ressalvaAdicional && (
                              <div className="ressalva-box">
                                <strong>Regra de adicional:</strong> {r.ressalvaAdicional}
                              </div>
                            )}
                          </div>

                          <div className="detail-box">
                            <h4>Auxílios e notas</h4>
                            {c.auxilios.length > 0 ? (
                              <ul className="detail-list" style={{ marginBottom: 10 }}>
                                {c.auxilios.map((aux, idx) => (
                                  <li key={idx}>
                                    <span>
                                      {aux.nome}
                                      {aux.porFilho ? ' (× filhos 0–6)' : ''}
                                      {!aux.entraNoTotalPadrao && !aux.porFilho ? ' (fora do total padrão)' : ''}
                                    </span>
                                    <strong>{aux.valor !== null ? formatBRL(aux.valor) : '—'}</strong>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="muted" style={{ margin: '0 0 8px', fontSize: '0.84rem' }}>
                                Sem auxílios cadastrados nesta rodada.
                              </p>
                            )}
                            {c.notas && <p style={{ margin: '0 0 8px', fontSize: '0.84rem' }}>{c.notas}</p>}
                            {c.pendencias.length > 0 && (
                              <div className="ressalva-box">
                                <strong>Pendências deste cargo:</strong> {c.pendencias.join(' · ')}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
