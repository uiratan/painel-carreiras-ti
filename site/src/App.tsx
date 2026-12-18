import { useCallback, useEffect, useMemo, useState } from 'react';
import perfilPadraoRaw from '@data/perfil.json';
import carreirasRaw from '@data/carreiras.json';
import cargosRaw from '@data/cargos.json';
import concursosRaw from '@data/concursos.json';
import pendenciasRaw from '@data/pendencias.json';
import trtsRaw from '@data/trts.json';
import editaisRaw from '@data/editais.json';
import type { Cargo, Carreira, CarreiraId, Concurso, DadosEditais, DadosTRTs, Pendencia, Perfil } from './lib/types';
import {
  calcularCargo,
  concursosDoCargo,
  formatBRL,
  formatData,
  LABELS_CARREIRA,
  LABELS_SITUACAO,
  SITUACOES_ATIVAS,
} from './lib/calculo';
import { itensVencidos } from './lib/frescor';
import { CalculadoraPerfil } from './components/CalculadoraPerfil';
import { GraficoVisaoGeral } from './components/GraficoVisaoGeral';
import { TabelaCargos, type OrdenacaoCargos } from './components/TabelaCargos';
import { PainelPendencias } from './components/PainelPendencias';
import { PainelCarreiras } from './components/PainelCarreiras';
import { PainelTRTs } from './components/PainelTRTs';
import { PainelEditais } from './components/PainelEditais';
import { PainelOportunidades } from './components/PainelOportunidades';
import { DetalheCargo } from './components/DetalheCargo';

const perfilPadrao = perfilPadraoRaw as Perfil;
const trts = trtsRaw as DadosTRTs;
const editais = editaisRaw as DadosEditais;
const carreiras = carreirasRaw as Carreira[];
const cargos = cargosRaw as Cargo[];
const concursos = concursosRaw as Concurso[];
const pendencias = pendenciasRaw as Pendencia[];

type Aba = 'oportunidades' | 'remuneracao' | 'carreiras' | 'tribunais' | 'pendencias';
type SubTribunais = 'trts' | 'editais';
type ModoGrafico = 'inicial' | 'carreira';

function lerCargoDoHash(): string | null {
  const m = window.location.hash.match(/^#cargo=(.+)$/);
  return m ? decodeURIComponent(m[1]) : null;
}

function resumoPerfil(p: Perfil): string {
  const partes: string[] = [];
  if (p.doutorado) partes.push('Doutorado');
  if (p.mestrado) partes.push('Mestrado');
  if (p.especializacoes > 0) partes.push(`${p.especializacoes} especialização(ões)`);
  if (p.cursos60h > 0) partes.push(`${p.cursos60h} curso(s) 60h`);
  if (p.cursos120h > 0) partes.push(`${p.cursos120h} curso(s) 120h`);
  if (p.certificacoes > 0) partes.push(`${p.certificacoes} certificação(ões)`);
  partes.push(`${p.filhos0a6} filho(s) 0–6`);
  return partes.join(' · ');
}

export function App() {
  const [aba, setAba] = useState<Aba>('oportunidades');
  const [subTribunais, setSubTribunais] = useState<SubTribunais>('trts');
  const [perfil, setPerfil] = useState<Perfil>(perfilPadrao);
  const [incluirRessalvas, setIncluirRessalvas] = useState(false);
  const [calcAberta, setCalcAberta] = useState(false);
  const [cargoAberto, setCargoAberto] = useState<string | null>(lerCargoDoHash);

  const [carreiraFiltro, setCarreiraFiltro] = useState<string>('todas');
  const [situacaoFiltro, setSituacaoFiltro] = useState<string>('todas');
  const [corteFiltro, setCorteFiltro] = useState<string>('todos');
  const [incluirSemTI, setIncluirSemTI] = useState(false);
  const [busca, setBusca] = useState<string>('');
  const [ordenacao, setOrdenacao] = useState<OrdenacaoCargos>('total');
  const [modoGrafico, setModoGrafico] = useState<ModoGrafico>('inicial');

  useEffect(() => {
    const onHash = () => setCargoAberto(lerCargoDoHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const abrirCargo = useCallback((id: string) => {
    window.location.hash = `cargo=${encodeURIComponent(id)}`;
  }, []);

  const fecharCargo = useCallback(() => {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    setCargoAberto(null);
  }, []);

  const todosCalculados = useMemo(
    () => cargos.map((c) => calcularCargo(c, perfil, incluirRessalvas, concursos)),
    [perfil, incluirRessalvas]
  );

  const resultadosPorCargo = useMemo(
    () => new Map(todosCalculados.map((r) => [r.cargo.id, r])),
    [todosCalculados]
  );

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    const list = todosCalculados.filter((r) => {
      const c = r.cargo;
      if (carreiraFiltro !== 'todas' && c.carreira !== carreiraFiltro) return false;
      if (!incluirSemTI && c.tipoTI === 'sem_ti_confirmado') return false;
      if (situacaoFiltro === 'ativos') {
        if (!SITUACOES_ATIVAS.includes(r.situacao)) return false;
      } else if (situacaoFiltro !== 'todas' && r.situacao !== situacaoFiltro) {
        return false;
      }
      if (corteFiltro === 'passa_cargo' && !r.passaNoCargo) return false;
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
      return b.totalComAuxilios - a.totalComAuxilios;
    });

    return list;
  }, [todosCalculados, carreiraFiltro, incluirSemTI, situacaoFiltro, corteFiltro, busca, ordenacao]);

  const kpis = useMemo(
    () => ({
      passaCargo: filtrados.filter((r) => r.passaNoCargo).length,
      passaTotal: filtrados.filter((r) => r.passaNoTotal).length,
    }),
    [filtrados]
  );

  const pendAbertas = useMemo(() => pendencias.filter((p) => !p.resolvida), []);
  const qtdOportunidades = useMemo(() => concursos.filter((c) => SITUACOES_ATIVAS.includes(c.situacao)).length, []);
  const vencidos = useMemo(() => itensVencidos({ cargos, concursos, pendencias }), []);

  const resultadoAberto = cargoAberto ? resultadosPorCargo.get(cargoAberto) : undefined;

  const abas: Array<{ id: Aba; rotulo: string }> = [
    { id: 'oportunidades', rotulo: `Oportunidades (${qtdOportunidades})` },
    { id: 'remuneracao', rotulo: 'Remuneração' },
    { id: 'carreiras', rotulo: 'Carreiras' },
    { id: 'tribunais', rotulo: 'Tribunais' },
    { id: 'pendencias', rotulo: `Pendências (${pendAbertas.length})` },
  ];

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>Painel de Carreiras TI</h1>
          <p className="header-sub">
            Fonte única em <code>data/</code> · Atualizado em {formatData(perfil.atualizadoEm)} ·{' '}
            {vencidos.length ? (
              <span
                className="header-alerta"
                title={vencidos.map((v) => `${v.orgao} · ${v.descricao.slice(0, 60)}: ${v.motivos.join('; ')}`).join('\n')}
              >
                {vencidos.length} {vencidos.length === 1 ? 'item' : 'itens'} a reconferir
              </span>
            ) : (
              'Nada vencido'
            )}{' '}
            · Carreiras policial e administrativa fora do escopo
          </p>
        </div>
        <nav className="tabs" aria-label="Seções do painel">
          {abas.map((a) => (
            <button
              key={a.id}
              type="button"
              className={`tab-btn ${aba === a.id ? 'active' : ''}`}
              onClick={() => setAba(a.id)}
            >
              {a.rotulo}
            </button>
          ))}
        </nav>
      </header>

      {aba === 'oportunidades' && (
        <PainelOportunidades
          concursos={concursos}
          resultadosPorCargo={resultadosPorCargo}
          criterioMinimo={perfil.criterioMinimo}
          onAbrirCargo={abrirCargo}
        />
      )}

      {aba === 'remuneracao' && (
        <>
          {calcAberta ? (
            <>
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
              <div className="perfil-recolher">
                <button type="button" className="btn-secondary" onClick={() => setCalcAberta(false)}>
                  Recolher calculadora
                </button>
              </div>
            </>
          ) : (
            <section className="card perfil-resumo" aria-label="Resumo do perfil">
              <div>
                <span className="kpi-label">Perfil</span>{' '}
                <strong>{resumoPerfil(perfil)}</strong>
                <span className="muted">
                  {' '}
                  · Corte {formatBRL(perfil.criterioMinimo)}
                  {incluirRessalvas ? ' · com adicionais vedados' : ''}
                </span>
              </div>
              <button type="button" className="btn-secondary" onClick={() => setCalcAberta(true)}>
                Editar perfil
              </button>
            </section>
          )}

          <div className="kpis">
            <div className="kpi-card">
              <div className="kpi-label">Passam no ingresso do cargo</div>
              <div className="kpi-value">
                {kpis.passaCargo} / {filtrados.length}
              </div>
              <div className="kpi-note">≥ {formatBRL(perfil.criterioMinimo)} antes de perfil e auxílios</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Passam no total bruto</div>
              <div className="kpi-value">
                {kpis.passaTotal} / {filtrados.length}
              </div>
              <div className="kpi-note">Ingresso + adicional do perfil + auxílios fixos</div>
            </div>
          </div>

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
                  <option value="todas">Todas as carreiras</option>
                  {(Object.keys(LABELS_CARREIRA) as CarreiraId[]).map((k) => (
                    <option key={k} value={k}>
                      {LABELS_CARREIRA[k]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label htmlFor="flt-sit">Situação do concurso</label>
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
                <label htmlFor="flt-corte">Corte {formatBRL(perfil.criterioMinimo)}</label>
                <select
                  id="flt-corte"
                  className="filter-input"
                  value={corteFiltro}
                  onChange={(e) => setCorteFiltro(e.target.value)}
                >
                  <option value="todos">Todos</option>
                  <option value="passa_cargo">Passa no ingresso do cargo</option>
                  <option value="passa_total">Passa no total bruto</option>
                  <option value="abaixo">Abaixo do corte</option>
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

              <label className={`toggle-chip ${incluirSemTI ? 'checked' : ''}`}>
                <input type="checkbox" checked={incluirSemTI} onChange={(e) => setIncluirSemTI(e.target.checked)} />
                Incluir cargos sem TI confirmado
              </label>
            </div>
          </section>

          <GraficoVisaoGeral
            resultados={filtrados}
            criterioMinimo={perfil.criterioMinimo}
            modoCarreira={modoGrafico}
            onModoCarreira={setModoGrafico}
            onAbrirCargo={abrirCargo}
          />

          <TabelaCargos
            resultados={filtrados}
            criterioMinimo={perfil.criterioMinimo}
            ordenacao={ordenacao}
            onOrdenar={setOrdenacao}
            onAbrirCargo={abrirCargo}
          />
        </>
      )}

      {aba === 'carreiras' && (
        <PainelCarreiras
          carreiras={carreiras}
          resultados={todosCalculados}
          concursos={concursos}
          onAbrirCargo={abrirCargo}
          onSelecionarCarreira={(id) => {
            setCarreiraFiltro(id);
            setAba('remuneracao');
          }}
        />
      )}

      {aba === 'tribunais' && (
        <>
          <nav className="subtabs" aria-label="Seções de tribunais">
            <button
              type="button"
              className={`subtab-btn ${subTribunais === 'trts' ? 'active' : ''}`}
              onClick={() => setSubTribunais('trts')}
            >
              Ranking TRTs
            </button>
            <button
              type="button"
              className={`subtab-btn ${subTribunais === 'editais' ? 'active' : ''}`}
              onClick={() => setSubTribunais('editais')}
            >
              Editais comparados ({editais.editais.length})
            </button>
          </nav>
          {subTribunais === 'trts' ? <PainelTRTs dados={trts} /> : <PainelEditais dados={editais} trts={trts} />}
        </>
      )}

      {aba === 'pendencias' && <PainelPendencias pendencias={pendencias} cargos={cargos} onAbrirCargo={abrirCargo} />}

      {resultadoAberto && (
        <DetalheCargo
          resultado={resultadoAberto}
          concursos={concursosDoCargo(resultadoAberto.cargo.id, concursos)}
          pendencias={pendAbertas.filter((p) => p.cargoId === resultadoAberto.cargo.id)}
          criterioMinimo={perfil.criterioMinimo}
          onFechar={fecharCargo}
        />
      )}
    </div>
  );
}
