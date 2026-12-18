import { useMemo, useState } from 'react';
import perfilPadraoRaw from '@data/perfil.json';
import carreirasRaw from '@data/carreiras.json';
import cargosRaw from '@data/cargos.json';
import concursosRaw from '@data/concursos.json';
import pendenciasRaw from '@data/pendencias.json';
import trtsRaw from '@data/trts.json';
import editaisRaw from '@data/editais.json';
import type { Cargo, Carreira, CarreiraId, Concurso, DadosEditais, DadosTRTs, Pendencia, Perfil } from './lib/types';
import { calcularCargo, formatBRL, LABELS_CARREIRA, LABELS_SITUACAO, LABELS_TIPO_TI } from './lib/calculo';
import { CalculadoraPerfil } from './components/CalculadoraPerfil';
import { GraficoVisaoGeral } from './components/GraficoVisaoGeral';
import { TabelaCargos } from './components/TabelaCargos';
import { PainelPendencias } from './components/PainelPendencias';
import { PainelCarreiras } from './components/PainelCarreiras';
import { PainelTRTs } from './components/PainelTRTs';
import { PainelEditais } from './components/PainelEditais';

const perfilPadrao = perfilPadraoRaw as Perfil;
const trts = trtsRaw as unknown as DadosTRTs;
const editais = editaisRaw as unknown as DadosEditais;
const carreiras = carreirasRaw as Carreira[];
const cargos = cargosRaw as Cargo[];
const concursos = concursosRaw as Concurso[];
const pendencias = pendenciasRaw as Pendencia[];

type Aba = 'visao_geral' | 'pendencias' | 'carreiras' | 'trts' | 'editais';
type Ordenacao = 'total' | 'perfil' | 'ingresso' | 'topo' | 'orgao';

export function App() {
  const [aba, setAba] = useState<Aba>('visao_geral');
  const [perfil, setPerfil] = useState<Perfil>(perfilPadrao);
  const [incluirRessalvas, setIncluirRessalvas] = useState(false);

  const [carreiraFiltro, setCarreiraFiltro] = useState<string>('todas');
  const [tipoTIFiltro, setTipoTIFiltro] = useState<string>('todos');
  const [situacaoFiltro, setSituacaoFiltro] = useState<string>('todas');
  const [corteFiltro, setCorteFiltro] = useState<string>('todos');
  const [fonteFiltro, setFonteFiltro] = useState<string>('todas');
  const [busca, setBusca] = useState<string>('');
  const [ordenacao, setOrdenacao] = useState<Ordenacao>('total');

  const todosCalculados = useMemo(
    () => cargos.map((c) => calcularCargo(c, perfil, incluirRessalvas)),
    [perfil, incluirRessalvas]
  );

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    const list = todosCalculados.filter((r) => {
      const c = r.cargo;
      if (carreiraFiltro !== 'todas' && c.carreira !== carreiraFiltro) return false;
      if (tipoTIFiltro === 'apenas_ti') {
        if (c.tipoTI === 'sem_ti_confirmado') return false;
      } else if (tipoTIFiltro !== 'todos' && c.tipoTI !== tipoTIFiltro) {
        return false;
      }
      if (situacaoFiltro === 'ativos') {
        if (!['aberto', 'em_andamento', 'autorizado', 'previsto'].includes(c.situacaoConcurso)) {
          return false;
        }
      } else if (situacaoFiltro !== 'todas' && c.situacaoConcurso !== situacaoFiltro) {
        return false;
      }
      if (fonteFiltro !== 'todas' && c.fonte.grau !== fonteFiltro) return false;
      if (corteFiltro === 'passa_cargo' && !r.passaNoCargo) return false;
      if (corteFiltro === 'passa_perfil' && !r.passaComPerfil) return false;
      if (corteFiltro === 'passa_total' && !r.passaNoTotal) return false;
      if (corteFiltro === 'abaixo' && r.passaNoTotal) return false;

      if (q) {
        const hay = `${c.orgao} ${c.cargo} ${c.lei} ${c.uf ?? ''} ${c.notas}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (ordenacao === 'orgao') return a.cargo.orgao.localeCompare(b.cargo.orgao, 'pt-BR');
      if (ordenacao === 'topo') {
        const aNull = a.cargo.topo === null;
        const bNull = b.cargo.topo === null;
        if (aNull !== bNull) return aNull ? 1 : -1;
        return (b.cargo.topo ?? 0) - (a.cargo.topo ?? 0);
      }
      const aNull = a.cargo.ingresso === null;
      const bNull = b.cargo.ingresso === null;
      if (aNull !== bNull) return aNull ? 1 : -1;
      if (ordenacao === 'ingresso') return b.ingresso - a.ingresso;
      if (ordenacao === 'perfil') return b.comPerfil - a.comPerfil;
      return b.totalComAuxilios - a.totalComAuxilios;
    });

    return list;
  }, [
    todosCalculados,
    carreiraFiltro,
    tipoTIFiltro,
    situacaoFiltro,
    fonteFiltro,
    corteFiltro,
    busca,
    ordenacao,
  ]);

  const kpis = useMemo(() => {
    const passaCargo = filtrados.filter((r) => r.passaNoCargo).length;
    const passaTotal = filtrados.filter((r) => r.passaNoTotal).length;
    const comLeiAtual = filtrados.filter((r) => r.cargo.fonte.grau === 'lei').length;
    const comTopo = filtrados.filter((r) => r.cargo.topo !== null).length;
    const comEvolucao = filtrados.filter((r) => Boolean(r.cargo.evolucao)).length;
    const pendAbertas = pendencias.filter((p) => !p.resolvida).length;
    return { passaCargo, passaTotal, comLeiAtual, comTopo, comEvolucao, pendAbertas };
  }, [filtrados]);

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>Painel de Carreiras TI</h1>
          <p className="header-sub">
            Fonte única em <code>data/</code> · Atualizado em {perfil.atualizadoEm} · Carreiras policial e administrativa fora do escopo
          </p>
        </div>
        <nav className="tabs" aria-label="Seções do painel">
          <button
            type="button"
            className={`tab-btn ${aba === 'visao_geral' ? 'active' : ''}`}
            onClick={() => setAba('visao_geral')}
          >
            Visão geral e calculadora
          </button>
          <button
            type="button"
            className={`tab-btn ${aba === 'carreiras' ? 'active' : ''}`}
            onClick={() => setAba('carreiras')}
          >
            Carreiras e concursos ({concursos.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${aba === 'trts' ? 'active' : ''}`}
            onClick={() => setAba('trts')}
          >
            TRTs – Analista TI
          </button>
          <button
            type="button"
            className={`tab-btn ${aba === 'editais' ? 'active' : ''}`}
            onClick={() => setAba('editais')}
          >
            Editais de tribunais ({editais.editais.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${aba === 'pendencias' ? 'active' : ''}`}
            onClick={() => setAba('pendencias')}
          >
            Pendências ({kpis.pendAbertas})
          </button>
        </nav>
      </header>

      {aba === 'visao_geral' && (
        <>
          <div className="kpis">
            <div className="kpi-card">
              <div className="kpi-label">Passam no ingresso fixo</div>
              <div className="kpi-value">{kpis.passaCargo}</div>
              <div className="kpi-note">
                ≥ {formatBRL(perfil.criterioMinimo)} antes de perfil e auxílios
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Passam no total bruto</div>
              <div className="kpi-value">{kpis.passaTotal}</div>
              <div className="kpi-note">Ingresso + adicional do perfil + auxílios fixos</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Com lei / tabela oficial</div>
              <div className="kpi-value">
                {kpis.comLeiAtual} / {filtrados.length}
              </div>
              <div className="kpi-note">Tabela remuneratória em lei (vs. edital)</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Com final de carreira</div>
              <div className="kpi-value">
                {kpis.comTopo} / {filtrados.length}
              </div>
              <div className="kpi-note">
                {kpis.comEvolucao} com regras de evolução estruturadas
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Pendências abertas</div>
              <div className="kpi-value">{kpis.pendAbertas}</div>
              <div className="kpi-note">Atos e editais futuros aguardando publicação</div>
            </div>
          </div>

          <CalculadoraPerfil
            perfil={perfil}
            incluirRessalvas={incluirRessalvas}
            onChange={setPerfil}
            onToggleRessalvas={setIncluirRessalvas}
            onReset={() => {
              setPerfil(perfilPadrao);
              setIncluirRessalvas(false);
            }}
          />

          <section className="card" aria-label="Filtros">
            <div className="filters-row">
              <div className="filter-group">
                <label htmlFor="flt-carreira">Carreira</label>
                <select
                  id="flt-carreira"
                  className="filter-input"
                  value={carreiraFiltro}
                  onChange={(e) => setCarreiraFiltro(e.target.value)}
                >
                  <option value="todas">Todas as 6 carreiras</option>
                  {(Object.keys(LABELS_CARREIRA) as CarreiraId[]).map((k) => (
                    <option key={k} value={k}>
                      {LABELS_CARREIRA[k]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label htmlFor="flt-ti">Tipo de TI</label>
                <select
                  id="flt-ti"
                  className="filter-input"
                  value={tipoTIFiltro}
                  onChange={(e) => setTipoTIFiltro(e.target.value)}
                >
                  <option value="todos">Todos</option>
                  <option value="apenas_ti">Com TI (cargo, área ou graduação)</option>
                  {Object.entries(LABELS_TIPO_TI).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label htmlFor="flt-sit">Situação</label>
                <select
                  id="flt-sit"
                  className="filter-input"
                  value={situacaoFiltro}
                  onChange={(e) => setSituacaoFiltro(e.target.value)}
                >
                  <option value="todas">Todas</option>
                  <option value="ativos">Aberto / Em andamento / Autorizado / Previsto</option>
                  {Object.entries(LABELS_SITUACAO).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label htmlFor="flt-corte">Critério R$ 20 mil</label>
                <select
                  id="flt-corte"
                  className="filter-input"
                  value={corteFiltro}
                  onChange={(e) => setCorteFiltro(e.target.value)}
                >
                  <option value="todos">Todos</option>
                  <option value="passa_cargo">Passa no ingresso do cargo</option>
                  <option value="passa_perfil">Passa com o perfil</option>
                  <option value="passa_total">Passa no total com auxílios</option>
                  <option value="abaixo">Abaixo do corte</option>
                </select>
              </div>

              <div className="filter-group">
                <label htmlFor="flt-fonte">Selo da fonte</label>
                <select
                  id="flt-fonte"
                  className="filter-input"
                  value={fonteFiltro}
                  onChange={(e) => setFonteFiltro(e.target.value)}
                >
                  <option value="todas">Todas</option>
                  <option value="edital">Edital</option>
                  <option value="lei">Lei / Tabela oficial</option>
                  <option value="compilacao">Compilação</option>
                  <option value="noticia">Notícia</option>
                </select>
              </div>

              <div className="filter-group">
                <label htmlFor="flt-ord">Ordenar por</label>
                <select
                  id="flt-ord"
                  className="filter-input"
                  value={ordenacao}
                  onChange={(e) => setOrdenacao(e.target.value as Ordenacao)}
                >
                  <option value="total">Total com auxílios (maior)</option>
                  <option value="perfil">Com o perfil (maior)</option>
                  <option value="ingresso">Ingresso fixo (maior)</option>
                  <option value="topo">Final de carreira / topo (maior)</option>
                  <option value="orgao">Órgão (A–Z)</option>
                </select>
              </div>

              <div className="filter-group grow">
                <label htmlFor="flt-busca">Buscar órgão, cargo ou lei</label>
                <input
                  id="flt-busca"
                  className="filter-input"
                  type="search"
                  placeholder="Ex.: Senado, TCU, SEFAZ-SP, 15.141..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                />
              </div>
            </div>
          </section>

          <GraficoVisaoGeral
            resultados={filtrados}
            criterioMinimo={perfil.criterioMinimo}
            modoCarreira={ordenacao === 'topo' ? 'carreira' : 'inicial'}
            onModoCarreira={(modo) => setOrdenacao(modo === 'carreira' ? 'topo' : 'total')}
          />

          <TabelaCargos resultados={filtrados} criterioMinimo={perfil.criterioMinimo} />

          <PainelPendencias
            pendencias={pendencias}
            compacto
            onVerTodas={() => setAba('pendencias')}
          />
        </>
      )}

      {aba === 'carreiras' && (
        <PainelCarreiras
          carreiras={carreiras}
          concursos={concursos}
          onSelecionarCarreira={(id) => {
            setCarreiraFiltro(id);
            setAba('visao_geral');
          }}
        />
      )}

      {aba === 'trts' && <PainelTRTs dados={trts} />}

      {aba === 'editais' && <PainelEditais dados={editais} trts={trts} />}

      {aba === 'pendencias' && <PainelPendencias pendencias={pendencias} />}
    </div>
  );
}
