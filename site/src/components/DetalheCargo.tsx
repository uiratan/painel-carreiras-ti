import { useEffect, useRef } from 'react';
import type { Concurso, Pendencia, ResultadoCalculo } from '../lib/types';
import { formatBRL, formatData, LABELS_CARREIRA } from '../lib/calculo';
import { motivosCargo, motivosConcurso, motivosPendencia } from '../lib/frescor';
import { SeloFonte, SeloPendencia, SeloReconferir, SeloRegime, SeloSituacao, SeloTipoTI } from './Badges';

interface Props {
  resultado: ResultadoCalculo;
  concursos: Concurso[];
  pendencias: Pendencia[];
  criterioMinimo: number;
  onFechar: () => void;
}

export function DetalheCargo({ resultado: r, concursos, pendencias, criterioMinimo, onFechar }: Props) {
  const c = r.cargo;
  const fecharRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar();
    };
    window.addEventListener('keydown', onKey);
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    fecharRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflowAnterior;
    };
  }, [onFechar]);

  const fixos = c.componentes.filter((comp) => comp.tipo === 'fixo');
  const variaveis = c.componentes.filter((comp) => comp.tipo !== 'fixo');
  const auxTotal = r.auxiliosFixos + r.auxiliosFilhos;
  const amplitude =
    c.ingresso !== null && c.topo !== null && c.ingresso > 0 && c.topo > c.ingresso ? c.topo - c.ingresso : null;

  return (
    <div className="modal-backdrop" onClick={onFechar}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-titulo"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal-header">
          <div>
            <h2 id="modal-titulo" className="card-title">
              {c.orgao}
              {c.uf ? ` (${c.uf})` : ''}
            </h2>
            <p className="card-subtitle">{c.cargo}</p>
            <div className="meta-badges">
              <span className="badge badge-carreira">{LABELS_CARREIRA[c.carreira]}</span>
              <SeloTipoTI tipo={c.tipoTI} />
              <SeloRegime regime={c.regime} />
              <SeloSituacao situacao={r.situacao} />
            </div>
          </div>
          <button ref={fecharRef} type="button" className="btn-secondary" onClick={onFechar} aria-label="Fechar detalhe">
            Fechar ✕
          </button>
        </header>

        <div className="modal-body">
          <div className="modal-coluna">
          <section className="modal-section">
            <h3>Remuneração</h3>
            <div className="modal-resumo">
              <div>
                <span className="kpi-label">Ingresso</span>
                <strong>{c.ingresso === null ? 'Sem tabela' : formatBRL(r.ingresso)}</strong>
              </div>
              <div>
                <span className="kpi-label">Com perfil</span>
                <strong>{c.ingresso === null ? '—' : formatBRL(r.comPerfil)}</strong>
              </div>
              <div>
                <span className="kpi-label">Total bruto</span>
                <strong>{c.ingresso === null ? '—' : formatBRL(r.totalComAuxilios)}</strong>
                {c.ingresso !== null && (
                  <span className={`badge ${r.passaNoTotal ? 'badge-passa' : 'badge-nao-passa'}`}>
                    {r.passaNoTotal ? '≥' : '<'} {formatBRL(criterioMinimo)}
                  </span>
                )}
              </div>
            </div>

            <div className="detail-box">
              <h4>Componentes fixos</h4>
              {fixos.length === 0 ? (
                <p className="muted modal-p">Tabela vigente não localizada.</p>
              ) : (
                <ul className="detail-list">
                  {fixos.map((comp, idx) => (
                    <li key={idx}>
                      <span title={comp.nota}>{comp.nome}</span>
                      <strong>{comp.valor !== null ? formatBRL(comp.valor) : 'a fechar'}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="detail-box">
              <h4>Adicional do perfil</h4>
              <ul className="detail-list">
                <li>
                  <span>Adicional calculado para o perfil</span>
                  <strong>
                    {r.adicionalExcluidoPorRegra
                      ? 'R$ 0 (vedado)'
                      : r.adicionalPerfil > 0
                      ? `+${formatBRL(r.adicionalPerfil)}`
                      : '—'}
                  </strong>
                </li>
              </ul>
              {r.ressalvaAdicional && (
                <div className="ressalva-box">
                  <strong>Regra de adicional:</strong> {r.ressalvaAdicional}
                </div>
              )}
            </div>

            <div className="detail-box">
              <h4>Auxílios</h4>
              {c.auxilios.length > 0 ? (
                <ul className="detail-list">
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
                  <li className="detail-total">
                    <span>Total de auxílios no perfil</span>
                    <strong>{formatBRL(auxTotal)}</strong>
                  </li>
                </ul>
              ) : (
                <p className="muted modal-p">Sem auxílios cadastrados nesta rodada.</p>
              )}
            </div>

            <div className="detail-box">
              <h4>Variáveis e condicionais (fora da soma)</h4>
              {variaveis.length === 0 ? (
                <p className="muted modal-p">Nenhuma parcela variável cadastrada.</p>
              ) : (
                <ul className="detail-list">
                  {variaveis.map((comp, idx) => (
                    <li key={idx}>
                      <span title={comp.nota}>
                        {comp.nome} <span className="variavel-pill">{comp.tipo}</span>
                      </span>
                      <strong>{comp.valor !== null ? formatBRL(comp.valor) : 'a fechar'}</strong>
                    </li>
                  ))}
                </ul>
              )}
              {(r.variavelPotencial > 0 || r.temVariavelSemValor) && (
                <p className="muted modal-p" style={{ marginTop: 8 }}>
                  Potencial fora da soma:{' '}
                  {r.variavelPotencial > 0 ? `até +${formatBRL(r.variavelPotencial)}` : ''}
                  {r.temVariavelSemValor ? `${r.variavelPotencial > 0 ? ' e ' : ''}parcela sem valor fechado` : ''}
                </p>
              )}
            </div>
          </section>

          {(c.evolucao || c.topo !== null) && (
            <section className="modal-section">
              <h3>Evolução</h3>
              <div className="detail-box">
                <ul className="detail-list" style={{ marginBottom: 8 }}>
                  <li>
                    <span>Inicial ({c.evolucao?.padraoInicial ?? 'ingresso'})</span>
                    <strong>{formatBRL(c.ingresso)}</strong>
                  </li>
                  <li>
                    <span>Final ({c.evolucao?.padraoFinal ?? 'topo'})</span>
                    <strong>{formatBRL(c.topo)}</strong>
                  </li>
                  {amplitude !== null && c.ingresso !== null && (
                    <li>
                      <span>Amplitude da carreira</span>
                      <strong>
                        +{formatBRL(amplitude)} (+{Math.round((amplitude / c.ingresso) * 100)}%)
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
                  <p className="modal-p">
                    <strong>Estrutura:</strong> {c.evolucao.estrutura}
                    {c.evolucao.intersticio ? ` · Interstício: ${c.evolucao.intersticio}` : ''}
                  </p>
                )}
                {c.evolucao?.regras && (
                  <p className="modal-p">
                    <strong>Como evolui:</strong> {c.evolucao.regras}
                  </p>
                )}
                {c.evolucao?.mestradoImpacto && (
                  <p className="modal-p muted">
                    <strong>Mestrado / qualificação:</strong> {c.evolucao.mestradoImpacto}
                  </p>
                )}
              </div>
            </section>
          )}
          </div>

          <div className="modal-coluna">
          <section className="modal-section">
            <h3>Concursos do cargo ({concursos.length})</h3>
            {concursos.length === 0 ? (
              <p className="muted modal-p">Nenhum concurso registrado para este cargo.</p>
            ) : (
              concursos.map((conc) => (
                <div key={conc.id} className="detail-box">
                  <div className="pend-head">
                    <strong>{conc.edital}</strong>
                    <div className="meta-badges">
                      <SeloSituacao situacao={conc.situacao} />
                      <SeloFonte grau={conc.fonteGrau} />
                      <SeloReconferir motivos={motivosConcurso(conc)} />
                    </div>
                  </div>
                  <ul className="detail-list">
                    {conc.banca && (
                      <li>
                        <span>Banca</span>
                        <strong>{conc.banca}</strong>
                      </li>
                    )}
                    {conc.vagasTI !== null && (
                      <li>
                        <span>Vagas de TI</span>
                        <strong>{conc.vagasTI}</strong>
                      </li>
                    )}
                    {conc.inscricaoFim && (
                      <li>
                        <span>Inscrição até</span>
                        <strong>{formatData(conc.inscricaoFim)}</strong>
                      </li>
                    )}
                    {conc.dataProva && (
                      <li>
                        <span>Prova</span>
                        <strong>{formatData(conc.dataProva)}</strong>
                      </li>
                    )}
                    {conc.validadeAte && (
                      <li>
                        <span>Validade até</span>
                        <strong>{formatData(conc.validadeAte)}</strong>
                      </li>
                    )}
                    <li>
                      <span>Conferido em</span>
                      <strong>{formatData(conc.verificadoEm)}</strong>
                    </li>
                  </ul>
                  {conc.notas && <p className="modal-p muted" style={{ marginTop: 8 }}>{conc.notas}</p>}
                </div>
              ))
            )}
          </section>

          <section className="modal-section">
            <h3>Pendências do cargo ({pendencias.length})</h3>
            {pendencias.length === 0 ? (
              <p className="muted modal-p">Nenhuma pendência aberta vinculada a este cargo.</p>
            ) : (
              pendencias.map((p) => (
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
              ))
            )}
          </section>

          <section className="modal-section">
            <h3>Lei e fonte</h3>
            <div className="detail-box">
              <p className="modal-p">
                <strong>Lei:</strong> {c.lei}
              </p>
              <p className="modal-p">
                <strong>Jornada:</strong> {c.jornadaHoras ? `${c.jornadaHoras}h` : 'Não informada'}
              </p>
              {c.evolucao?.vigenciaTabela && (
                <p className="modal-p">
                  <strong>Vigência da tabela:</strong> {c.evolucao.vigenciaTabela}
                </p>
              )}
              <p className="modal-p">
                <SeloFonte grau={c.fonte.grau} /> <SeloReconferir motivos={motivosCargo(c)} />{' '}
                <strong>Lida em {formatData(c.fonte.dataLeitura)}:</strong> {c.fonte.descricao}
                {c.fonte.url && (
                  <>
                    {' '}
                    <a href={c.fonte.url} target="_blank" rel="noreferrer">
                      Abrir fonte
                    </a>
                  </>
                )}
              </p>
              {c.notas && <p className="modal-p muted">{c.notas}</p>}
            </div>
          </section>
          </div>
        </div>
      </div>
    </div>
  );
}
