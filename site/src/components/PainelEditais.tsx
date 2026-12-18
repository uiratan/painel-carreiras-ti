import { useMemo, useState, type ReactNode } from 'react';
import type { DadosEditais, DadosTRTs, Edital, FonteEdital, TemaEdital, Tribunal } from '../lib/types';
import { formatBRL } from '../lib/calculo';
import { formatNum, formatPct } from '../lib/trts';
import {
  diasAte,
  formatData,
  LABELS_CLASSE_TEMA,
  LABELS_SELO_EDITAL,
  LABELS_SITUACAO_EDITAL,
  matrizTemas,
  situacaoEdital,
  valorPorQuestao,
  type ClasseTema,
} from '../lib/editais';

interface Props {
  dados: DadosEditais;
  trts: DadosTRTs;
}

const LABELS_RAMO: Record<string, string> = {
  trabalho: 'Justiça do Trabalho',
  federal: 'Justiça Federal',
  eleitoral: 'Justiça Eleitoral',
  militar: 'Justiça Militar',
  superior: 'Tribunais superiores',
  estadual: 'Justiça Estadual',
  contas: 'Tribunais de contas',
};

function SeloFonteEdital({ fonte }: { fonte: FonteEdital | null }) {
  if (!fonte) return <span className="badge badge-ti-sem">sem fonte</span>;
  const rotulo = LABELS_SELO_EDITAL[fonte.selo] ?? fonte.selo;
  const cls = `badge badge-selo-${fonte.selo}`;
  if (!fonte.url) {
    return (
      <span className={cls} title={fonte.descricao ?? rotulo}>
        {rotulo}
      </span>
    );
  }
  return (
    <a className={cls} href={fonte.url} target="_blank" rel="noreferrer" title={fonte.descricao ?? rotulo}>
      {rotulo}
    </a>
  );
}

function SeloSituacaoEdital({ e }: { e: Edital }) {
  const s = situacaoEdital(e);
  const cls = s === 'inscricoes_abertas' ? 'badge-passa' : s === 'inscricoes_em_breve' ? 'badge-lei' : 'badge-carreira';
  return <span className={`badge ${cls}`}>{LABELS_SITUACAO_EDITAL[s]}</span>;
}

function prazoInscricao(e: Edital): string {
  const s = situacaoEdital(e);
  if (s === 'inscricoes_em_breve') return `abrem em ${diasAte(e.cronograma.inscricaoInicio)} dias`;
  if (s === 'inscricoes_abertas') return `terminam em ${diasAte(e.cronograma.inscricaoFim)} dias`;
  return '';
}

function prazoProva(e: Edital): string {
  const d = diasAte(e.cronograma.prova);
  return d !== null && d >= 0 ? `em ${d} dias` : '';
}

function cotasTexto(e: Edital): string {
  const c = e.cotas;
  const partes: string[] = [];
  if (c.pcd !== null) partes.push(`PcD ${c.pcd}%`);
  if (c.negros !== null) partes.push(`negros ${c.negros}%`);
  if (c.indigenas !== null) partes.push(`indígenas ${c.indigenas}%`);
  if (c.quilombolas !== null) partes.push(`quilombolas ${c.quilombolas}%`);
  if (c.trans !== null) partes.push(`trans ${c.trans}%`);
  return partes.join(' · ');
}

function duracaoTexto(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
}

function ultimoAnexoIV(t: Tribunal) {
  const s = t.analistasAnexoIV?.serie ?? [];
  return s.length ? s[s.length - 1] : null;
}

function primeiroAnexoIVDesde(t: Tribunal, ref: string) {
  return (t.analistasAnexoIV?.serie ?? []).find((p) => p.ref >= ref) ?? null;
}

interface PropsMatriz {
  titulo: string;
  descricao: string;
  editais: Edital[];
  temas: TemaEdital[];
  parte: keyof Edital['conteudo'];
}

function MatrizConteudo({ titulo, descricao, editais, temas, parte }: PropsMatriz) {
  const [filtroClasse, setFiltroClasse] = useState<'todas' | ClasseTema>('todas');
  const matriz = useMemo(() => matrizTemas(editais, temas, parte), [editais, temas, parte]);
  const filtrada = filtroClasse === 'todas' ? matriz : matriz.filter((l) => l.classe === filtroClasse);
  const contagem = useMemo(() => {
    const c: Record<ClasseTema, number> = { comum: 0, parcial: 0, exclusivo: 0 };
    for (const l of matriz) c[l.classe] += 1;
    return c;
  }, [matriz]);
  const idFiltro = `ed-classe-${parte}`;

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">{titulo}</h2>
          <p className="card-subtitle">
            {descricao} Entre os selecionados: {contagem.comum} comuns, {contagem.parcial} em mais de um, {contagem.exclusivo} exclusivos.
          </p>
        </div>
        <div className="filters-row">
          <div className="filter-group">
            <label htmlFor={idFiltro}>Mostrar</label>
            <select
              id={idFiltro}
              className="filter-input"
              value={filtroClasse}
              onChange={(e) => setFiltroClasse(e.target.value as 'todas' | ClasseTema)}
            >
              <option value="todas">Todos os temas</option>
              <option value="comum">{LABELS_CLASSE_TEMA.comum}</option>
              <option value="parcial">{LABELS_CLASSE_TEMA.parcial}</option>
              <option value="exclusivo">{LABELS_CLASSE_TEMA.exclusivo}</option>
            </select>
          </div>
        </div>
      </div>
      <div className="table-wrap">
        <table className="data-table matriz-table">
          <thead>
            <tr>
              <th>Grupo</th>
              <th>Tema</th>
              {editais.map((e) => (
                <th key={e.id} className="matriz-col">
                  {e.tribunal}
                </th>
              ))}
              <th>Classe</th>
            </tr>
          </thead>
          <tbody>
            {filtrada.map((l) => (
              <tr key={l.tema.id}>
                <td className="muted">{l.tema.grupo}</td>
                <td>{l.tema.nome}</td>
                {editais.map((e) => (
                  <td key={e.id} className={`matriz-cel ${l.presenca[e.id] ? 'tem' : ''}`}>
                    {l.presenca[e.id] ? '●' : ''}
                  </td>
                ))}
                <td>
                  <span className={`badge badge-classe-${l.classe}`}>{LABELS_CLASSE_TEMA[l.classe]}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function PainelEditais({ dados, trts }: Props) {
  const [ramo, setRamo] = useState<string>('todos');
  const [selecionados, setSelecionados] = useState<string[]>(() => dados.editais.map((e) => e.id));

  const ramos = useMemo(() => Array.from(new Set(dados.editais.map((e) => e.ramo))), [dados]);
  const disponiveis = useMemo(
    () => dados.editais.filter((e) => ramo === 'todos' || e.ramo === ramo),
    [dados, ramo]
  );
  const comparados = useMemo(
    () => disponiveis.filter((e) => selecionados.includes(e.id)),
    [disponiveis, selecionados]
  );
  const tribunais = useMemo(() => new Map(trts.tribunais.map((t) => [t.id, t])), [trts]);

  function alternar(id: string) {
    setSelecionados((atual) => (atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id]));
  }

  const linhasComparativo: { rotulo: string; valor: (e: Edital) => ReactNode }[] = [
    { rotulo: 'Cargo (código)', valor: (e) => `${e.cargo.codigo} – ${e.cargo.nome}` },
    { rotulo: 'Requisito', valor: (e) => e.cargo.requisito },
    { rotulo: 'Vagas', valor: (e) => e.cargo.vagas },
    { rotulo: 'Remuneração inicial', valor: (e) => formatBRL(e.cargo.remuneracaoInicial) },
    { rotulo: 'Taxa', valor: (e) => formatBRL(e.cargo.taxa) },
    {
      rotulo: 'Inscrições',
      valor: (e) => `${formatData(e.cronograma.inscricaoInicio)} a ${formatData(e.cronograma.inscricaoFim)}`,
    },
    {
      rotulo: 'Prova',
      valor: (e) =>
        `${formatData(e.cronograma.prova)}${e.cronograma.turno ? ` (${e.cronograma.turno})` : ''} – ${e.cronograma.cidades.join(', ')}`,
    },
    {
      rotulo: 'Questões gerais / específicas',
      valor: (e) => `${e.prova.gerais.questoes} / ${e.prova.especificos.questoes}`,
    },
    { rotulo: 'Pesos', valor: (e) => `${e.prova.gerais.peso} / ${e.prova.especificos.peso}` },
    {
      rotulo: 'Peso das específicas na objetiva',
      valor: (e) => (
        <>
          {formatPct(valorPorQuestao(e).participacaoEspecificos)} <span className="badge badge-selo-calculo">Cálculo</span>
        </>
      ),
    },
    {
      rotulo: '1 questão específica vale',
      valor: (e) => (
        <>
          {formatNum(valorPorQuestao(e).especificaEmGerais, 2)} questão(ões) geral(is){' '}
          <span className="badge badge-selo-calculo">Cálculo</span>
        </>
      ),
    },
    { rotulo: 'Duração', valor: (e) => duracaoTexto(e.prova.duracaoMin) },
    {
      rotulo: 'Nota mínima',
      valor: (e) => `${formatNum(e.prova.notaMinima, 2)} (cotas: ${formatNum(e.prova.notaMinimaCotas, 2)})`,
    },
    {
      rotulo: 'Discursiva',
      valor: (e) => `${e.prova.discursiva.tipo}, ${e.prova.discursiva.linhas} linhas – tema: ${e.prova.discursiva.tema}`,
    },
    {
      rotulo: 'Discursivas corrigidas (ampla concorrência)',
      valor: (e) =>
        e.prova.discursiva.limiteCorrecaoAC === null ? (
          <span className="muted">—</span>
        ) : (
          <strong className={e.prova.discursiva.limiteCorrecaoAC <= 50 ? 'texto-alerta' : undefined}>
            até a {formatNum(e.prova.discursiva.limiteCorrecaoAC, 0)}ª posição
          </strong>
        ),
    },
    {
      rotulo: 'Inscritos no cargo',
      valor: (e) =>
        e.inscritos ? (
          <>
            {formatNum(e.inscritos.valor, 0)} em {formatData(e.inscritos.data)} <SeloFonteEdital fonte={e.inscritos.fonte} />
          </>
        ) : (
          <span className="muted">ainda não divulgado</span>
        ),
    },
    {
      rotulo: 'Corrigidas ÷ inscritos',
      valor: (e) =>
        e.inscritos && e.prova.discursiva.limiteCorrecaoAC !== null ? (
          <>
            {formatPct(e.prova.discursiva.limiteCorrecaoAC / e.inscritos.valor, 1)}{' '}
            <span className="badge badge-selo-calculo">Cálculo</span>
          </>
        ) : (
          <span className="muted">—</span>
        ),
    },
    { rotulo: 'Cotas', valor: (e) => cotasTexto(e) },
    { rotulo: 'Lotação', valor: (e) => e.cargo.lotacao },
    {
      rotulo: 'Validade',
      valor: (e) => `${e.validadeAnos} anos${e.prorrogavel ? ', prorrogável por igual período' : ''}`,
    },
    {
      rotulo: 'Aproveitamento por outros órgãos',
      valor: (e) => (e.aproveitamento ? 'Sim, com interesse do candidato' : 'Não previsto'),
    },
    { rotulo: 'Desempate', valor: (e) => e.prova.desempate.join(' → ') },
  ];

  return (
    <>
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Editais de tribunais – TI</h2>
            <p className="card-subtitle">
              {dados.escopo} Fonte: <code>data/editais.json</code> (atualizado em {formatData(dados.atualizadoEm)}).
              Situação calculada pela data de hoje.
            </p>
          </div>
          <div className="filters-row">
            <div className="filter-group">
              <label htmlFor="ed-ramo">Ramo</label>
              <select id="ed-ramo" className="filter-input" value={ramo} onChange={(e) => setRamo(e.target.value)}>
                <option value="todos">Todos</option>
                {ramos.map((r) => (
                  <option key={r} value={r}>
                    {LABELS_RAMO[r] ?? r}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <div className="edital-selecao">
          {disponiveis.map((e) => (
            <label key={e.id} className={`toggle-chip ${selecionados.includes(e.id) ? 'checked' : ''}`}>
              <input type="checkbox" checked={selecionados.includes(e.id)} onChange={() => alternar(e.id)} />
              {e.tribunal} · {e.edital}
            </label>
          ))}
        </div>
      </section>

      {comparados.length === 0 ? (
        <section className="card">
          <p className="muted">Selecione ao menos um edital.</p>
        </section>
      ) : (
        <>
          <div className="edital-grid">
            {comparados.map((e) => (
              <section key={e.id} className="card edital-card">
                <div className="edital-card-head">
                  <h3 className="card-title">
                    {e.tribunal} <span className="muted">({e.uf.join('/')})</span>
                  </h3>
                  <SeloSituacaoEdital e={e} />
                </div>
                <p className="cargo-desc">
                  {e.edital} · {e.banca} · publicado em {formatData(e.publicacao)} <SeloFonteEdital fonte={e.fonte} />
                </p>
                <div className="metric-row">
                  <span>Inscrições</span>
                  <span>
                    {formatData(e.cronograma.inscricaoInicio)} a {formatData(e.cronograma.inscricaoFim)}
                    {prazoInscricao(e) && <span className="muted"> ({prazoInscricao(e)})</span>}
                  </span>
                </div>
                <div className="metric-row">
                  <span>Prova</span>
                  <span>
                    {formatData(e.cronograma.prova)}
                    {prazoProva(e) && <span className="muted"> ({prazoProva(e)})</span>}
                  </span>
                </div>
                <div className="metric-row">
                  <span>Taxa</span>
                  <span>{formatBRL(e.cargo.taxa)}</span>
                </div>
                <div className="metric-row">
                  <span>Inscritos</span>
                  <span>{e.inscritos ? formatNum(e.inscritos.valor, 0) : '—'}</span>
                </div>
                <div className="metric-row">
                  <span>Lotação</span>
                  <span className="edital-valor">{e.cargo.lotacao}</span>
                </div>
                {e.retificacoes.length > 0 && (
                  <div className="edital-bloco">
                    <h4>Retificações</h4>
                    <ul className="edital-lista">
                      {e.retificacoes.map((r) => (
                        <li key={r.numero}>
                          <strong>{r.numero}</strong> ({formatData(r.data)}){r.afetaTI && <span className="badge badge-afeta-ti">afeta TI</span>}: {r.resumo}{' '}
                          <SeloFonteEdital fonte={r.fonte} />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {e.notas.length > 0 && (
                  <div className="edital-bloco">
                    <h4>Análise</h4>
                    <ul className="edital-lista">
                      {e.notas.map((n) => (
                        <li key={n}>{n}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            ))}
          </div>

          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Comparativo lado a lado</h2>
                <p className="card-subtitle">
                  Valores lidos no edital. O valor por questão é cálculo: a nota objetiva é a média ponderada das notas (0 a 10) de cada prova, então uma
                  questão vale o peso da prova dividido pelo número de questões dela.
                </p>
              </div>
            </div>
            <div className="table-wrap">
              <table className="data-table comparativo-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    {comparados.map((e) => (
                      <th key={e.id}>{e.tribunal}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {linhasComparativo.map((l) => (
                    <tr key={l.rotulo}>
                      <th scope="row">{l.rotulo}</th>
                      {comparados.map((e) => (
                        <td key={e.id}>{l.valor(e)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <MatrizConteudo
            titulo="Conhecimentos gerais"
            descricao="Temas agrupados a partir do Anexo II de cada edital."
            editais={comparados}
            temas={dados.temasGerais}
            parte="gerais"
          />

          <MatrizConteudo
            titulo="Conteúdo de TI (conhecimentos específicos)"
            descricao="Temas agrupados a partir dos conhecimentos específicos do Anexo II de cada edital."
            editais={comparados}
            temas={dados.temas}
            parte="especificos"
          />

          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Chance de nomeação</h2>
                <p className="card-subtitle">
                  Dados de <code>data/trts.json</code>. Os cargos vagos do Anexo IV somam todas as áreas e especialidades de Analista Judiciário, não só TI. Toda
                  nomeação depende de autorização do CSJT e de orçamento.
                </p>
              </div>
            </div>
            <div className="table-wrap">
              <table className="data-table comparativo-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    {comparados.map((e) => (
                      <th key={e.id}>{e.tribunal}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Analistas vagos (Anexo IV, último ponto)</th>
                    {comparados.map((e) => {
                      const t = e.tribunalId ? tribunais.get(e.tribunalId) : undefined;
                      const p = t ? ultimoAnexoIV(t) : null;
                      const ini = t ? primeiroAnexoIVDesde(t, '2024-04') : null;
                      return (
                        <td key={e.id}>
                          {p ? (
                            <>
                              {formatNum(p.vagos, 0)} de {formatNum(p.total, 0)} ({p.ref})
                              {ini && ini.ref !== p.ref && (
                                <div className="muted">
                                  {formatNum(ini.vagos, 0)} em {ini.ref}
                                </div>
                              )}
                            </>
                          ) : (
                            <span className="muted">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th scope="row">Autorizações de provimento na LOA (todos os cargos)</th>
                    {comparados.map((e) => {
                      const t = e.tribunalId ? tribunais.get(e.tribunalId) : undefined;
                      const loa = t?.provimentoLOA?.length ? t.provimentoLOA[t.provimentoLOA.length - 1] : null;
                      return (
                        <td key={e.id}>
                          {loa ? (
                            <>
                              {loa.autorizacoes ?? '—'} em {loa.ano}
                              {loa.motivo && <div className="muted">{loa.motivo}</div>}
                            </>
                          ) : (
                            <span className="muted">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th scope="row">Cargos efetivos vagos (todos)</th>
                    {comparados.map((e) => {
                      const t = e.tribunalId ? tribunais.get(e.tribunalId) : undefined;
                      const v = t?.cargosVagosTotal;
                      return (
                        <td key={e.id}>
                          {v && v.valor !== null ? `${formatNum(v.valor, 0)}${v.data ? ` (${formatData(v.data)})` : ''}` : <span className="muted">—</span>}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th scope="row">Concurso anterior de TI</th>
                    {comparados.map((e) => {
                      const t = e.tribunalId ? tribunais.get(e.tribunalId) : undefined;
                      const u = t?.ultimoConcurso;
                      const n = t?.nomeadosTI;
                      return (
                        <td key={e.id}>
                          {u ? (
                            <>
                              {u.edital} ({u.banca})
                              {n?.valor !== null && n?.valor !== undefined && (
                                <div>
                                  {formatNum(n.valor, 0)} nomeados de TI{n.periodo ? ` em ${n.periodo}` : ''}
                                </div>
                              )}
                              {n?.detalhe && <div className="muted">{n.detalhe}</div>}
                            </>
                          ) : (
                            <span className="muted">sem dado</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th scope="row">Lista de aprovados da ampla concorrência</th>
                    {comparados.map((e) => (
                      <td key={e.id}>
                        {e.prova.discursiva.limiteCorrecaoAC !== null
                          ? `no máximo ${formatNum(e.prova.discursiva.limiteCorrecaoAC, 0)} nomes (limite de correção da discursiva)`
                          : '—'}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}
