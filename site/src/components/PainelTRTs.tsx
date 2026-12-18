import { Fragment, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { DadosTRTs, FonteTRT, Tribunal } from '../lib/types';
import {
  calcularTRT,
  deficitTIC,
  formatNum,
  formatPct,
  LABELS_BASE,
  LABELS_CONFIANCA,
  LABELS_SELO_TRT,
  pessoalTIC,
  simularRateio,
  type ResultadoTRT,
  type ValorTIC,
} from '../lib/trts';
import { LABELS_SITUACAO } from '../lib/calculo';
import { SeloSituacao } from './Badges';

interface Props {
  dados: DadosTRTs;
}

type Ordem = 'indicador' | 'nomeadosTI' | 'servidoresTIC' | 'vagosTIC' | 'deficitTIC' | 'numero';
type ModoGrafico = 'indicador' | 'autorizacoes' | 'nomeacoesAnalistas';

const CORES_CONFIANCA = { alta: '#15803d', media: '#b45309', baixa: '#94a3b8' };
const ATIVOS = ['aberto', 'em_andamento', 'autorizado', 'previsto'];

function SeloTRT({ fonte }: { fonte: FonteTRT | null }) {
  if (!fonte) return <span className="badge badge-ti-sem">sem fonte</span>;
  const rotulo = LABELS_SELO_TRT[fonte.selo] ?? fonte.selo;
  return (
    <a
      className={`badge badge-selo-${fonte.selo}`}
      href={fonte.url}
      target="_blank"
      rel="noreferrer"
      title={fonte.descricao ?? rotulo}
      onClick={(e) => e.stopPropagation()}
    >
      {rotulo}
    </a>
  );
}

function valorOuLacuna(v: number | null | undefined, casas = 0) {
  return v === null || v === undefined ? <span className="muted">—</span> : formatNum(v, casas);
}

function CelulaTIC({ v }: { v: ValorTIC | null }) {
  if (!v) return <span className="muted">—</span>;
  return (
    <>
      {formatNum(v.valor, 0)}
      {v.base && <div className="topo-meta">{v.base}</div>}
    </>
  );
}

function ordenar(lista: ResultadoTRT[], ordem: Ordem): ResultadoTRT[] {
  const chave = (r: ResultadoTRT): number | null => {
    if (ordem === 'indicador') return r.indicador;
    if (ordem === 'nomeadosTI') return r.t.nomeadosTI.valor;
    if (ordem === 'servidoresTIC') return pessoalTIC(r.t).servidores?.valor ?? null;
    if (ordem === 'vagosTIC') return pessoalTIC(r.t).vagos?.valor ?? null;
    if (ordem === 'deficitTIC') return deficitTIC(r.t)?.valor ?? null;
    return -r.t.numero;
  };
  return [...lista].sort((a, b) => {
    const ka = chave(a);
    const kb = chave(b);
    if (ka === null && kb === null) return a.t.numero - b.t.numero;
    if (ka === null) return 1;
    if (kb === null) return -1;
    return kb - ka;
  });
}

function SeloItem171({ resposta }: { resposta: string | null | undefined }) {
  if (!resposta) return <span className="badge badge-ti-sem">sem resposta</span>;
  const cls = resposta === 'Sim' ? 'badge-conf-alta' : resposta === 'Não' ? 'badge-conf-media' : 'badge-conf-baixa';
  return <span className={`badge ${cls}`}>{resposta}</span>;
}

function rotuloCurto(t: Tribunal) {
  return `${t.numero}ª ${t.uf.join('/')}`;
}

export function PainelTRTs({ dados }: Props) {
  const [ordem, setOrdem] = useState<Ordem>('indicador');
  const [modoGrafico, setModoGrafico] = useState<ModoGrafico>('indicador');
  const [filtroSituacao, setFiltroSituacao] = useState<string>('todos');
  const [filtroConfianca, setFiltroConfianca] = useState<string>('todas');
  const [expandido, setExpandido] = useState<string | null>(null);
  const prov = dados.provimentoCSJT;
  const [totalSimulacao, setTotalSimulacao] = useState<number>(prov.simulacao.totalTRTs ?? 294);

  const resultados = useMemo(() => dados.tribunais.map((t) => calcularTRT(t)), [dados]);

  const simulacao = useMemo(
    () => simularRateio(dados.tribunais, totalSimulacao, prov.excluidosPorPL),
    [dados, totalSimulacao, prov.excluidosPorPL]
  );
  const conferencia2026 = useMemo(() => {
    const soma = dados.tribunais.reduce((s, t) => s + (t.provimentoLOA.find((p) => p.ano === prov.ano)?.autorizacoes ?? 0), 0);
    const modelo = simularRateio(dados.tribunais, soma, prov.excluidosPorPL);
    const divergentes = dados.tribunais.filter(
      (t) => (t.provimentoLOA.find((p) => p.ano === prov.ano)?.autorizacoes ?? 0) !== modelo.get(t.id)
    ).length;
    return { soma, divergentes };
  }, [dados, prov.ano, prov.excluidosPorPL]);

  const filtrados = useMemo(() => {
    const lista = resultados.filter((r) => {
      if (filtroSituacao === 'ativos' && !ATIVOS.includes(r.t.proximoConcurso.situacao)) return false;
      if (filtroConfianca !== 'todas' && r.confianca !== filtroConfianca) return false;
      return true;
    });
    return ordenar(lista, ordem);
  }, [resultados, filtroSituacao, filtroConfianca, ordem]);

  const kpis = useMemo(() => {
    const comIndicador = resultados.filter((r) => r.indicador !== null).length;
    const ativos = resultados.filter((r) => ATIVOS.includes(r.t.proximoConcurso.situacao)).length;
    const nomeadosTI = resultados.reduce((s, r) => s + (r.t.nomeadosTI.valor ?? 0), 0);
    const comNomeados = resultados.filter((r) => r.t.nomeadosTI.valor !== null).length;
    const altas = resultados.filter((r) => r.confianca === 'alta').length;
    const criacao = resultados.reduce((s, r) => s + r.vagasCriacaoTI, 0);
    return { comIndicador, ativos, nomeadosTI, comNomeados, altas, criacao };
  }, [resultados]);

  const dadosGrafico = useMemo(() => {
    const valor = (r: ResultadoTRT) =>
      modoGrafico === 'indicador'
        ? r.indicador
        : modoGrafico === 'autorizacoes'
        ? r.autorizacoes
        : r.agregado?.nomeacoesAnalistasAno ?? null;
    return resultados
      .map((r) => ({ nome: rotuloCurto(r.t), valor: valor(r), confianca: r.confianca, id: r.t.id }))
      .filter((d) => d.valor !== null)
      .sort((a, b) => (b.valor as number) - (a.valor as number));
  }, [resultados, modoGrafico]);

  return (
    <>
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">TRTs – Analista Judiciário de TI: onde a nomeação é mais provável</h2>
            <p className="card-subtitle">
              Remuneração igual nos 24 TRTs (Lei 11.416/2006); o ranking olha só a chance de nomeação. Fontes oficiais:
              editais, DOU/DEJT, transparência dos tribunais e consolidações do CSJT. Dados agregados de Analista (todas as
              especialidades) aparecem separados e não entram no indicador de TI. Atualizado em {dados.atualizadoEm}.
            </p>
          </div>
        </div>
        <div className="kpis">
          <div className="kpi-card">
            <div className="kpi-label">Com indicador de TI</div>
            <div className="kpi-value">{kpis.comIndicador} / 24</div>
            <div className="kpi-note">{kpis.altas} com confiança alta</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Concursos ativos</div>
            <div className="kpi-value">{kpis.ativos}</div>
            <div className="kpi-note">Aberto, em andamento, autorizado ou previsto</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Nomeados de TI (último ciclo)</div>
            <div className="kpi-value">{kpis.nomeadosTI}</div>
            <div className="kpi-note">Soma de {kpis.comNomeados} TRTs com dado oficial</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Autorizações {prov.ano} (TRTs)</div>
            <div className="kpi-value">{conferencia2026.soma}</div>
            <div className="kpi-note">Rateio CSJT para todos os cargos; {prov.totalTRTs} previstas na LOA</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Cargos de TI em PL</div>
            <div className="kpi-value">{kpis.criacao}</div>
            <div className="kpi-note">Analista TI a criar por lei (PL do TRT-10), fora do rateio</div>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Comparativo</h2>
            <p className="card-subtitle">
              {modoGrafico === 'indicador'
                ? 'Nomeações de TI esperadas por ano. Cor = confiança (verde alta, âmbar média, cinza baixa).'
                : modoGrafico === 'autorizacoes'
                ? `Autorizações de provimento ${prov.ano} distribuídas pelo CSJT (todos os cargos efetivos).`
                : 'Analistas não estáveis ÷ 3 (Anexo IV-a): ritmo médio de nomeação de Analistas de todas as áreas nos últimos 3 anos.'}
            </p>
          </div>
          <div className="filters-row">
            {(['indicador', 'autorizacoes', 'nomeacoesAnalistas'] as ModoGrafico[]).map((m) => (
              <button
                key={m}
                type="button"
                className={`btn-secondary ${modoGrafico === m ? 'btn-active' : ''}`}
                onClick={() => setModoGrafico(m)}
              >
                {m === 'indicador' ? 'Indicador TI' : m === 'autorizacoes' ? `Autorizações ${prov.ano}` : 'Nomeações de Analistas/ano'}
              </button>
            ))}
          </div>
        </div>
        {dadosGrafico.length ? (
          <div style={{ width: '100%', height: 320 }}>
            <ResponsiveContainer>
              <BarChart data={dadosGrafico} margin={{ top: 8, right: 8, bottom: 30, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="nome" angle={-45} textAnchor="end" interval={0} fontSize={11} height={50} />
                <YAxis fontSize={11} />
                <Tooltip formatter={(v: number) => formatNum(v, 1)} />
                <Bar dataKey="valor" name="Valor">
                  {dadosGrafico.map((d) => (
                    <Cell
                      key={d.id}
                      fill={modoGrafico === 'indicador' ? CORES_CONFIANCA[d.confianca] : '#1d4ed8'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="muted">Nenhum TRT com dado suficiente para este modo.</p>
        )}
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Ranking dos 24 TRTs – TI</h2>
            <p className="card-subtitle">
              Só dados de TI/TIC. Indicador = média anual de nomeações de TI na lista oficial do tribunal (até 3 anos); na falta, nomeados de TI do último concurso ÷ anos de validade; na falta, autorizações LOA × participação de TI nas nomeações. Dados gerais de cada TRT (todos os cargos) ficam no quadro seguinte. Clique na
              linha para ver fontes, notas e lacunas.
            </p>
          </div>
          <div className="filters-row">
            <div className="filter-group">
              <label htmlFor="trt-ord">Ordenar por</label>
              <select id="trt-ord" className="filter-input" value={ordem} onChange={(e) => setOrdem(e.target.value as Ordem)}>
                <option value="indicador">Indicador de TI</option>
                <option value="nomeadosTI">Nomeados de TI</option>
                <option value="servidoresTIC">Servidores de TIC</option>
                <option value="vagosTIC">Cargos de TIC vagos (RG 2025)</option>
                <option value="deficitTIC">Déficit de TIC</option>
                <option value="numero">Número do TRT</option>
              </select>
            </div>
            <div className="filter-group">
              <label htmlFor="trt-sit">Concurso</label>
              <select id="trt-sit" className="filter-input" value={filtroSituacao} onChange={(e) => setFiltroSituacao(e.target.value)}>
                <option value="todos">Todos</option>
                <option value="ativos">Só com concurso ativo</option>
              </select>
            </div>
            <div className="filter-group">
              <label htmlFor="trt-conf">Confiança</label>
              <select id="trt-conf" className="filter-input" value={filtroConfianca} onChange={(e) => setFiltroConfianca(e.target.value)}>
                <option value="todas">Todas</option>
                <option value="alta">Alta</option>
                <option value="media">Média</option>
                <option value="baixa">Baixa</option>
              </select>
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table ranking-ti">
            <thead>
              <tr>
                <th>TRT</th>
                <th>Próximo concurso</th>
                <th>Último concurso TI</th>
                <th className="num">Nomeados TI</th>
                <th className="num">Indicador TI/ano</th>
                <th>Confiança</th>
                <th className="num" title="Servidores de TIC no Relatório de Gestão 2025">Servidores TIC</th>
                <th className="num" title="Mínimo do referencial da Res. CNJ 370/2021 (ENTIC-JUD) ou do CSJT">Mínimo TIC</th>
                <th className="num" title="Cargos de TIC vagos no Relatório de Gestão 2025 (Analista + Técnico)">Vagos TIC</th>
                <th className="num" title="Déficit de TIC em relação ao referencial da Res. CNJ 370/2021">Déficit TIC</th>
                <th title="iGovTIC-JUD 2026, item 17.1">Quadro compatível (iGov 2026)</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((r) => {
                const t = r.t;
                const aberto = expandido === t.id;
                const uc = t.ultimoConcurso;
                return (
                  <Fragment key={t.id}>
                    <tr className={`row-main ${aberto ? 'expanded' : ''}`} onClick={() => setExpandido(aberto ? null : t.id)}>
                      <td>
                        <div className="orgao-cell">
                          <span className="orgao-name">
                            TRT-{t.numero} ({t.uf.join('/')})
                          </span>
                          <span className="cargo-desc">{t.sede}</span>
                          {r.vagasCriacaoTI > 0 && (
                            <span className="badge badge-ti-cargo">+{r.vagasCriacaoTI} cargos TI em PL</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <SeloSituacao situacao={t.proximoConcurso.situacao} />
                      </td>
                      <td>
                        {uc ? (
                          <div className="orgao-cell">
                            <span>
                              {uc.ano ?? '—'} · {uc.banca ?? '—'}
                            </span>
                            <span className="topo-meta">
                              {uc.vagasTI !== null ? `${uc.vagasTI} vaga(s) TI` : 'vagas TI —'}
                              {uc.cadastroReserva ? ' + CR' : ''}
                              {uc.validadeAte ? ` · validade ${uc.validadeAte}` : ''}
                            </span>
                          </div>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td className="num">{valorOuLacuna(t.nomeadosTI.valor)}</td>
                      <td className="num">
                        <strong>{valorOuLacuna(r.indicador, 1)}</strong>
                        {r.base && <div className="topo-meta">{r.base === 'loa' ? 'LOA' : r.base === 'anexo_v' ? 'lista oficial' : 'histórico'}</div>}
                      </td>
                      <td>
                        <span className={`badge badge-conf-${r.confianca}`}>{LABELS_CONFIANCA[r.confianca]}</span>
                      </td>
                      <td className="num">
                        <CelulaTIC v={pessoalTIC(t).servidores} />
                      </td>
                      <td className="num">
                        <CelulaTIC v={pessoalTIC(t).minimo} />
                      </td>
                      <td className="num">
                        <CelulaTIC v={pessoalTIC(t).vagos} />
                      </td>
                      <td className="num">
                        {(() => {
                          const d = deficitTIC(t);
                          const pct = t.ticRelatorioGestao?.valor?.deficitPct;
                          if (!d && pct != null) return <>{formatPct(pct)}<div className="topo-meta">do mínimo</div></>;
                          if (!d) return <span className="muted">—</span>;
                          const meta = [d.base === 'forca' ? 'força de trabalho' : null, d.calculado ? 'cálculo' : null].filter(Boolean);
                          return (
                            <>
                              {formatNum(d.valor, 0)}
                              {meta.length > 0 && <div className="topo-meta">{meta.join(', ')}</div>}
                            </>
                          );
                        })()}
                      </td>
                      <td>
                        <SeloItem171 resposta={t.ticIgov2026?.item171} />
                      </td>
                    </tr>
                    {aberto && (
                      <tr>
                        <td colSpan={11}>
                          <DetalheTRT r={r} anoProv={prov.ano} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="chart-legend-note">
          Servidores, mínimo, vagos e déficit de TIC vêm do Relatório de Gestão 2025 de cada TRT e somam Analista e Técnico
          de TI, salvo quando o relatório separa (ver detalhe). Mínimo = referencial da Res. CNJ 370/2021 (ENTIC-JUD) ou o
          mínimo do CSJT, como o relatório declarar. Quando a célula diz "força de trabalho", o número inclui comissionados e
          terceirizados; "só Analistas TI" é o quadro ocupado de Analista de TI de outra fonte oficial. Só entram dados
          publicados em 2026; célula vazia = o relatório não informa. Os números declarados pelo TRT ao CNJ no iGovTIC-JUD
          2024 aparecem apenas no detalhe, como referência histórica. Déficit declarado pelo tribunal ou calculado
          (necessários menos quadro). Quadro compatível = resposta do item 17.1 do iGovTIC-JUD 2026 (CNJ); a base de 2026
          não publica os quantitativos de cargos.
        </p>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Dados gerais dos TRTs (todos os cargos) e provimentos do CSJT</h2>
            <p className="card-subtitle">
              {prov.lei}: {prov.totalJT} reposições na Justiça do Trabalho ({prov.totalTST} TST, {prov.totalTRTs} TRTs). {prov.criterio}{' '}
              {prov.observacoes}
            </p>
            <p className="card-subtitle">
              Fonte: <SeloTRT fonte={prov.fonte} /> {prov.fonte?.descricao}
            </p>
          </div>
          <div className="filter-group">
            <label htmlFor="sim-total">Simulação {prov.simulacao.ano}: total para os TRTs</label>
            <input
              id="sim-total"
              className="filter-input"
              type="number"
              min={0}
              step={10}
              value={totalSimulacao}
              onChange={(e) => setTotalSimulacao(Math.max(0, Number(e.target.value) || 0))}
            />
          </div>
        </div>
        <p className="ressalva-box">
          Conferência do modelo (cálculo): com total de {conferencia2026.soma}, o rateio quadrático com teto nos cargos vagos
          reproduz a distribuição de {prov.ano} com {conferencia2026.divergentes} divergência(s). {prov.simulacao.nota} A
          simulação mantém os mesmos excluídos e os dados de carga e vagos de {prov.ano}.{' '}
          {prov.simulacao.fonte && <SeloTRT fonte={prov.simulacao.fonte} />}
        </p>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>TRT</th>
                <th className="num">KTL/FTSJud 2025</th>
                <th className="num">Cargos vagos (todos)</th>
                <th className="num">Autoriz. {prov.ano}</th>
                <th className="num">Simulação {prov.simulacao.ano} (cálculo)</th>
                <th className="num" title="Analistas de todas as áreas (Anexo IV-a)">Nomeações Anal./ano*</th>
                <th className="num" title="Analistas de todas as áreas (Anexo IV-a)">Aposent. Anal./ano*</th>
                <th className="num" title="Analistas no padrão 13 (topo)">Padrão 13*</th>
                <th>Observação</th>
              </tr>
            </thead>
            <tbody>
              {[...dados.tribunais]
                .sort((a, b) => (simulacao.get(b.id) ?? 0) - (simulacao.get(a.id) ?? 0) || a.numero - b.numero)
                .map((t) => {
                  const p = t.provimentoLOA.find((x) => x.ano === prov.ano);
                  const ag = resultados.find((r) => r.t.id === t.id)?.agregado ?? null;
                  return (
                    <tr key={t.id}>
                      <td>TRT-{t.numero} ({t.uf.join('/')})</td>
                      <td className="num">{formatNum(t.ktlFtsJud.valor, 1)}</td>
                      <td className="num">{formatNum(t.cargosVagosTotal.valor, 0)}</td>
                      <td className="num">{formatNum(p?.autorizacoes ?? null, 0)}</td>
                      <td className="num">{formatNum(simulacao.get(t.id) ?? null, 0)}</td>
                      <td className="num">{valorOuLacuna(ag?.nomeacoesAnalistasAno ?? null, 1)}</td>
                      <td className="num">{valorOuLacuna(ag?.aposentadoriasAno ?? null, 1)}</td>
                      <td className="num">{formatPct(ag?.pctPadrao13 ?? null)}</td>
                      <td className="muted">
                        {p?.motivo ?? ''}
                        {t.criacaoCargosTI
                          ? ` ${t.criacaoCargosTI.pl}: ${t.criacaoCargosTI.analistaTI} Analista TI${
                              t.criacaoCargosTI.tecnicoTI ? ` + ${t.criacaoCargosTI.tecnicoTI} Técnico TI` : ''
                            } (${t.criacaoCargosTI.situacao})`
                          : ''}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
        <p className="chart-legend-note">
          * Colunas com asterisco vêm do Anexo IV-a consolidado pelo CSJT e somam Analistas de todas as áreas e
          especialidades; servem de contexto, não entram no indicador de TI. Nomeações/ano = não estáveis ÷ 3 (estágio
          probatório). Aposentadorias/ano = variação de aposentados em 2 a 4 anos, sem os pontos atípicos da série.
        </p>
      </section>
    </>
  );
}

function LinhaMetrica({ rotulo, valor, fonte, extra }: { rotulo: string; valor: string; fonte: FonteTRT | null; extra?: string | null }) {
  return (
    <div className="metric-row">
      <span>
        <strong>{rotulo}:</strong> {valor}
        {extra ? <span className="muted"> — {extra}</span> : null}
      </span>
      <SeloTRT fonte={fonte} />
    </div>
  );
}

function DetalheTRT({ r, anoProv }: { r: ResultadoTRT; anoProv: number }) {
  const t = r.t;
  const uc = t.ultimoConcurso;
  const porAno = t.nomeacoesTIPorAno.valor;
  const serie = t.analistasAnexoIV.serie;
  const ultimos = serie.slice(-7);
  return (
    <div className="detail-grid">
      <div className="detail-box">
        <h4>Métricas de TI</h4>
        <LinhaMetrica
          rotulo="Último concurso"
          valor={
            uc
              ? `${uc.ano ?? '—'} · ${uc.edital ?? ''} · ${uc.banca ?? ''} · ${uc.especialidade ?? ''} · vagas TI ${uc.vagasTI ?? '—'}${uc.cadastroReserva ? ' + CR' : ''}`
              : '—'
          }
          fonte={uc?.fonte ?? null}
          extra={uc ? `homologação ${uc.homologacao ?? '—'}, validade ${uc.validadeAte ?? '—'}${uc.prorrogado ? ' (prorrogado)' : ''}, ${uc.situacao ?? ''}` : null}
        />
        <LinhaMetrica rotulo="Nomeados de TI" valor={formatNum(t.nomeadosTI.valor, 0)} fonte={t.nomeadosTI.fonte} extra={[t.nomeadosTI.periodo, t.nomeadosTI.detalhe].filter(Boolean).join(' · ')} />
        <LinhaMetrica rotulo="Quadro de TI ocupado" valor={formatNum(t.quadroOcupadoTI.valor, 0)} fonte={t.quadroOcupadoTI.fonte} extra={t.quadroOcupadoTI.data ?? t.quadroOcupadoTI.detalhe} />
        <LinhaMetrica
          rotulo="Nomeações de TI por ano"
          valor={porAno ? Object.entries(porAno).map(([a, n]) => `${a}: ${n}`).join(' · ') : '—'}
          fonte={t.nomeacoesTIPorAno.fonte}
          extra={t.nomeacoesTIPorAno.detalhe}
        />
        <LinhaMetrica rotulo="Vacâncias de TI" valor={formatNum(t.vacanciasTI.valor, 0)} fonte={t.vacanciasTI.fonte} extra={t.vacanciasTI.anos ? Object.entries(t.vacanciasTI.anos).map(([a, n]) => `${a}: ${n}`).join(' · ') : t.vacanciasTI.detalhe} />
        <LinhaMetrica rotulo="Cargos vagos de TI" valor={formatNum(t.cargosVagosTI.valor, 0)} fonte={t.cargosVagosTI.fonte} extra={t.cargosVagosTI.data} />
        <LinhaMetrica rotulo="Participação de TI nas nomeações" valor={formatPct(t.participacaoTINomeacoes.valor, 1)} fonte={t.participacaoTINomeacoes.fonte} extra={t.participacaoTINomeacoes.detalhe} />
        <LinhaMetrica rotulo="Próximo concurso" valor={LABELS_SITUACAO[t.proximoConcurso.situacao]} fonte={t.proximoConcurso.fonte} extra={t.proximoConcurso.descricao} />
      </div>
      <div className="detail-box">
        <h4>Indicador (cálculo)</h4>
        <ul className="detail-list">
          <li>LOA × participação de TI: {formatNum(r.estimLOA, 1)}</li>
          <li>Média de nomeações de TI, últimos 3 anos: {formatNum(r.estimAnexoV, 1)}</li>
          <li>Nomeados de TI ÷ anos de validade: {formatNum(r.estimHistorico, 1)}</li>
          <li>
            Usado: <strong>{r.base ? LABELS_BASE[r.base] : 'nenhum dado suficiente'}</strong> · métricas de TI com fonte: {r.metricasTI}/7
          </li>
          {r.rotatividadeTI !== null && <li>Rotatividade de TI: {formatPct(r.rotatividadeTI, 1)} ao ano</li>}
          {r.mesesAteEvento !== null && <li>{r.mesesAteEvento} meses {r.eventoDescricao}</li>}
          <li>
            Autorizações {anoProv}: {formatNum(r.autorizacoes, 0)}
            {t.provimentoLOA.find((p) => p.ano === anoProv)?.motivo ? ` (${t.provimentoLOA.find((p) => p.ano === anoProv)?.motivo})` : ''}
          </li>
          {t.criacaoCargosTI && (
            <li>
              {t.criacaoCargosTI.pl}: {t.criacaoCargosTI.analistaTI} Analista TI — {t.criacaoCargosTI.situacao} <SeloTRT fonte={t.criacaoCargosTI.fonte} />
            </li>
          )}
        </ul>
        <h4>Analistas, todas as áreas (Anexo IV-a)</h4>
        <table className="data-table mini-table">
          <thead>
            <tr>
              <th>Ref.</th>
              <th className="num">Ocupados</th>
              <th className="num">Vagos</th>
              <th className="num">Não estáveis</th>
              <th className="num">Aposentados</th>
            </tr>
          </thead>
          <tbody>
            {ultimos.map((p) => (
              <tr key={p.ref}>
                <td>{p.ref}</td>
                <td className="num">{p.ocupados}</td>
                <td className="num">{p.vagos}</td>
                <td className="num">{p.naoEstaveis}</td>
                <td className="num">{p.aposentados ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="metric-row">
          <span className="muted">Série completa: {serie.length} quadrimestres ({serie[0]?.ref} a {serie[serie.length - 1]?.ref})</span>
          <SeloTRT fonte={t.analistasAnexoIV.fonte} />
        </div>
      </div>
      <DetalheTIC2026 t={t} />
      {(t.notas.length > 0 || t.lacunas.length > 0) && (
        <div className="detail-box">
          {t.notas.length > 0 && (
            <>
              <h4>Notas</h4>
              <ul className="detail-list">
                {t.notas.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </>
          )}
          {t.lacunas.length > 0 && (
            <>
              <h4>Lacunas</h4>
              <ul className="detail-list">
                {t.lacunas.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function DetalheTIC2026({ t }: { t: Tribunal }) {
  const rg = t.ticRelatorioGestao;
  const v = rg?.valor;
  const ig = t.ticIgov2026;
  const ig24 = t.ticIgov2024;
  const d = deficitTIC(t);
  const num = (x: number | null | undefined) => (x === null || x === undefined ? '—' : formatNum(x, 0));
  return (
    <div className="detail-box">
      <h4>TIC em 2026</h4>
      {v ? (
        <>
          <LinhaMetrica
            rotulo="Cargos de TIC vagos (RG 2025)"
            valor={num(v.vagosTIC)}
            fonte={rg?.fonte ?? null}
            extra={[v.dataBase ? `data-base ${v.dataBase}` : null, rg?.periodo].filter(Boolean).join(' · ') || null}
          />
          <LinhaMetrica
            rotulo="Quadro / servidores de TIC"
            valor={`${num(v.quadroTIC)} / ${num(v.servidoresTIC)}`}
            fonte={rg?.fonte ?? null}
            extra={v.necessarios != null ? `mínimo necessário ${num(v.necessarios)}` : null}
          />
          {(v.forcaTrabalhoTotal != null || v.forcaTrabalhoMinima != null) && (
            <LinhaMetrica
              rotulo="Força de trabalho de TIC"
              valor={`${num(v.forcaTrabalhoTotal)} de ${num(v.forcaTrabalhoMinima)} necessários`}
              fonte={rg?.fonte ?? null}
              extra="inclui comissionados e terceirizados"
            />
          )}
          {v.analistaTI && (
            <LinhaMetrica
              rotulo="Analista Judiciário – TI"
              valor={`${num(v.analistaTI.ocupados)} ocupados, ${num(v.analistaTI.vagos)} vagos`}
              fonte={rg?.fonte ?? null}
            />
          )}
          {v.saidas != null && <LinhaMetrica rotulo="Saídas de TIC no ano" valor={num(v.saidas)} fonte={rg?.fonte ?? null} />}
          <LinhaMetrica
            rotulo="Déficit de TIC"
            valor={d ? formatNum(d.valor, 0) : '—'}
            fonte={d?.calculado ? { url: rg?.fonte?.url ?? '', selo: 'calculo', descricao: 'Necessários menos quadro, sobre os valores do Relatório de Gestão' } : rg?.fonte ?? null}
            extra={d ? `${d.base === 'forca' ? 'força de trabalho' : 'quadro permanente'}${d.calculado ? ' (cálculo)' : ' (declarado)'}` : null}
          />
          {v.deficitPct != null && (
            <LinhaMetrica rotulo="Déficit de TIC (percentual)" valor={formatPct(v.deficitPct)} fonte={rg?.fonte ?? null} extra="em relação ao mínimo de servidores de TIC do CNJ" />
          )}
          {rg?.detalhe && <p className="muted">“{rg.detalhe}”</p>}
        </>
      ) : (
        <div className="metric-row">
          <span className="muted">Relatório de Gestão 2025 sem números de TIC{rg?.detalhe ? ` (${rg.detalhe})` : ''}.</span>
          <SeloTRT fonte={rg?.fonte ?? null} />
        </div>
      )}
      {ig24 && (
        <>
          <h4>Histórico: iGovTIC-JUD 2024 (declarado pelo TRT ao CNJ, fora do quadro)</h4>
          <LinhaMetrica
            rotulo="Cargos de TIC: quadro / ocupados / vagos"
            valor={`${num(ig24.quadroTIC)} / ${num(ig24.ocupados)} / ${num(ig24.vagos)}`}
            fonte={ig24.fonte}
            extra={`ocupados inclui comissionados · ${ig24.periodo}`}
          />
          <LinhaMetrica
            rotulo="Cargos necessários (Guia da ENTIC-JUD)"
            valor={num(ig24.necessarios)}
            fonte={ig24.fonte}
            extra={`usuários internos ${num(ig24.usuariosInternos)}, total de usuários de TIC ${num(ig24.turtic)}`}
          />
          {ig24.necessarios != null && ig24.quadroTIC != null && (
            <LinhaMetrica
              rotulo="Déficit de TIC em 2024"
              valor={formatNum(ig24.necessarios - ig24.quadroTIC, 0)}
              fonte={{ url: ig24.fonte.url, selo: 'calculo', descricao: 'Cargos necessários menos cargos do quadro, iGovTIC-JUD 2024' }}
              extra="necessários menos quadro (cálculo)"
            />
          )}
          {ig24.observacao && <p className="muted">{ig24.observacao}</p>}
        </>
      )}
      {ig && (
        <>
          <LinhaMetrica
            rotulo="17.1 Quadro de TIC compatível com o referencial"
            valor={ig.item171 ?? 'sem resposta válida'}
            fonte={ig.fonte}
            extra={ig.nota171 !== null ? `nota ${formatNum(ig.nota171, 1)}` : null}
          />
          <LinhaMetrica
            rotulo="17.2 Valorização e retenção dos servidores de TIC"
            valor={ig.item172 ?? 'sem resposta válida'}
            fonte={ig.fonte}
            extra={ig.nota172 !== null ? `nota ${formatNum(ig.nota172, 1)}` : null}
          />
          <LinhaMetrica
            rotulo="17.3 Análise de rotatividade"
            valor={ig.item173 ?? 'sem resposta válida'}
            fonte={ig.fonte}
            extra={ig.notaPergunta17 !== null ? `nota ponderada da pergunta 17: ${formatNum(ig.notaPergunta17, 1)}` : null}
          />
        </>
      )}
    </div>
  );
}
