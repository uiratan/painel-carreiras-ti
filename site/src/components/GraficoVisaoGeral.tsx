import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ResultadoCalculo } from '../lib/types';
import { formatBRL, LABELS_CARREIRA, LABELS_FONTE, LABELS_REGIME } from '../lib/calculo';

type ModoCarreira = 'inicial' | 'carreira';

interface Props {
  resultados: ResultadoCalculo[];
  criterioMinimo: number;
  modoCarreira: ModoCarreira;
  onModoCarreira: (modo: ModoCarreira) => void;
  onAbrirCargo?: (cargoId: string) => void;
}

interface ChartDatum {
  id: string;
  nomeCurto: string;
  ingresso: number;
  adicionalPerfil: number;
  auxilios: number;
  total: number;
  ganhoCarreira: number;
  topo: number | null;
  res: ResultadoCalculo;
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: ChartDatum }> }) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  const r = d.res;
  const c = r.cargo;

  return (
    <div className="chart-tooltip">
      <h4>
        {c.orgao}
        {c.uf ? ` (${c.uf})` : ''}
      </h4>
      <div className="muted" style={{ marginBottom: 6 }}>
        {c.cargo} · {LABELS_CARREIRA[c.carreira]} · {LABELS_REGIME[c.regime]}
      </div>
      <div className="chart-tooltip-row">
        <span>Ingresso fixo</span>
        <strong>{formatBRL(r.ingresso)}</strong>
      </div>
      <div className="chart-tooltip-row">
        <span>Adicional do perfil</span>
        <strong>{formatBRL(r.adicionalPerfil)}</strong>
      </div>
      <div className="chart-tooltip-row">
        <span>Subtotal com perfil</span>
        <strong>{formatBRL(r.comPerfil)}</strong>
      </div>
      <div className="chart-tooltip-row">
        <span>Auxílios (fixos + filhos)</span>
        <strong>{formatBRL(r.auxiliosFixos + r.auxiliosFilhos)}</strong>
      </div>
      <div
        className="chart-tooltip-row"
        style={{ borderTop: '1px solid #dde2e8', paddingTop: 6, marginTop: 6 }}
      >
        <span>Total bruto inicial</span>
        <strong>{formatBRL(r.totalComAuxilios)}</strong>
      </div>
      {c.topo !== null && (
        <div className="chart-tooltip-row" style={{ color: '#4338ca' }}>
          <span>
            Final de carreira
            {c.evolucao?.anosMinimosTopo ? ` (${c.evolucao.anosMinimosTopo} anos)` : ''}
          </span>
          <strong>{formatBRL(c.topo)}</strong>
        </div>
      )}
      {(r.variavelPotencial > 0 || r.temVariavelSemValor) && (
        <div className="ressalva-box">
          Fora da soma (variável/condicional):{' '}
          {r.variavelPotencial > 0 ? `+ até ${formatBRL(r.variavelPotencial)}` : 'valor não fechado'}
        </div>
      )}
      {r.ressalvaAdicional && (
        <div className="muted" style={{ marginTop: 6, fontSize: '0.76rem' }}>
          {r.ressalvaAdicional}
        </div>
      )}
      <div className="muted" style={{ marginTop: 6, fontSize: '0.75rem' }}>
        Fonte: <strong>{LABELS_FONTE[c.fonte.grau]}</strong> — {c.fonte.descricao}
      </div>
    </div>
  );
}

export function GraficoVisaoGeral({ resultados, criterioMinimo, modoCarreira, onModoCarreira, onAbrirCargo }: Props) {
  const [mostrarTodos, setMostrarTodos] = useState(false);

  const validos = resultados.filter((r) =>
    modoCarreira === 'carreira' ? r.cargo.ingresso !== null && r.cargo.topo !== null : r.cargo.ingresso !== null
  );
  const exibidos = mostrarTodos ? validos : validos.slice(0, 22);

  const data: ChartDatum[] = exibidos.map((r) => {
    const labelBase = r.cargo.orgao.length > 26 ? `${r.cargo.orgao.slice(0, 24)}…` : r.cargo.orgao;
    const sufixo =
      r.cargo.id === 'tce-pe-analista-ti'
        ? ' (Analista)'
        : r.cargo.id === 'tce-pe-auditor-ti'
        ? ' (Auditor)'
        : r.cargo.id === 'rfb-analista-tributario'
        ? ' (Analista)'
        : r.cargo.id === 'agencias-analista-adm'
        ? ' (Analista Adm.)'
        : r.cargo.id === 'agencias-especialista'
        ? ' (Especialista)'
        : '';
    const topo = r.cargo.topo;
    const ganhoCarreira = topo !== null && topo > r.ingresso ? Math.round((topo - r.ingresso) * 100) / 100 : 0;
    return {
      id: r.cargo.id,
      nomeCurto: `${labelBase}${sufixo}`,
      ingresso: r.ingresso,
      adicionalPerfil: r.adicionalPerfil,
      auxilios: r.auxiliosFixos + r.auxiliosFilhos,
      total: r.totalComAuxilios,
      ganhoCarreira,
      topo,
      res: r,
    };
  });

  const height = Math.max(360, data.length * 32 + 40);
  const maxValor = Math.max(
    ...data.map((d) => (modoCarreira === 'inicial' ? d.total : d.ingresso + d.ganhoCarreira)),
    criterioMinimo + 4000
  );
  const passoEixo = maxValor > 50000 ? 10000 : 5000;
  const limiteEixo = Math.ceil((maxValor + 1000) / passoEixo) * passoEixo;
  const ticksEixo = Array.from({ length: limiteEixo / passoEixo + 1 }, (_, i) => i * passoEixo);

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            {modoCarreira === 'inicial'
              ? 'Comparativo mensal bruto (ingresso + perfil + auxílios)'
              : 'Amplitude de carreira (salário inicial fixo → final de carreira)'}
          </h2>
          <p className="card-subtitle">
            {modoCarreira === 'inicial'
              ? `Exibindo ${data.length} de ${validos.length} cargos com tabela fechada. Parcelas variáveis (prêmios/pontos) ficam fora do gráfico.`
              : `Exibindo ${data.length} de ${validos.length} cargos com inicial e final (topo) mapeados em tabela oficial.`}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn-secondary ${modoCarreira === 'inicial' ? 'btn-active' : ''}`}
            onClick={() => onModoCarreira('inicial')}
          >
            Ingresso + auxílios
          </button>
          <button
            type="button"
            className={`btn-secondary ${modoCarreira === 'carreira' ? 'btn-active' : ''}`}
            onClick={() => onModoCarreira('carreira')}
          >
            Inicial → Final
          </button>
          {validos.length > 22 && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setMostrarTodos((v) => !v)}
            >
              {mostrarTodos ? 'Mostrar top 22' : `Mostrar todos (${validos.length})`}
            </button>
          )}
        </div>
      </div>

      {data.length === 0 ? (
        <p className="muted">Nenhum cargo com valor numérico corresponde aos filtros atuais.</p>
      ) : (
        <div style={{ width: '100%', height }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 24, right: 32, left: 10, bottom: 10 }}
              style={onAbrirCargo ? { cursor: 'pointer' } : undefined}
              onClick={(estado) => {
                const id = (estado?.activePayload?.[0]?.payload as ChartDatum | undefined)?.id;
                if (id && onAbrirCargo) onAbrirCargo(id);
              }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
              <XAxis
                type="number"
                tickFormatter={(v: number) => `R$ ${(v / 1000).toFixed(0)}k`}
                domain={[0, limiteEixo]}
                ticks={ticksEixo}
                fontSize={12}
              />
              <YAxis type="category" dataKey="nomeCurto" width={190} fontSize={12} interval={0} />
              <Tooltip content={<CustomTooltip />} />
              {modoCarreira === 'inicial'
                ? [
                    <Bar key="ingresso" dataKey="ingresso" name="Ingresso fixo" stackId="a" fill="#1d4ed8" radius={[0, 0, 0, 0]} />,
                    <Bar key="adicionalPerfil" dataKey="adicionalPerfil" name="Adicional do perfil" stackId="a" fill="#0f766e" />,
                    <Bar key="auxilios" dataKey="auxilios" name="Auxílios fixos + filhos" stackId="a" fill="#d97706" radius={[0, 4, 4, 0]} />,
                  ]
                : [
                    <Bar key="inicial" dataKey="ingresso" name="Inicial fixo" stackId="b" fill="#1d4ed8" radius={[0, 0, 0, 0]} />,
                    <Bar key="ganhoCarreira" dataKey="ganhoCarreira" name="Evolução até o final" stackId="b" fill="#6366f1" radius={[0, 4, 4, 0]} />,
                  ]}
              <ReferenceLine
                x={criterioMinimo}
                stroke="#b91c1c"
                strokeWidth={2}
                strokeDasharray="5 3"
                label={{
                  value: `Corte ${formatBRL(criterioMinimo)}`,
                  position: 'top',
                  fill: '#b91c1c',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="chart-legend-note">
        {modoCarreira === 'inicial' ? (
          <>
            <span>
              <span className="legend-dot" style={{ background: '#1d4ed8' }} />
              Ingresso fixo
            </span>
            <span>
              <span className="legend-dot" style={{ background: '#0f766e' }} />
              Adicional do perfil (mestrado/cursos/certs)
            </span>
            <span>
              <span className="legend-dot" style={{ background: '#d97706' }} />
              Auxílios fixos + pré-escolar
            </span>
          </>
        ) : (
          <>
            <span>
              <span className="legend-dot" style={{ background: '#1d4ed8' }} />
              Salário inicial fixo
            </span>
            <span>
              <span className="legend-dot" style={{ background: '#6366f1' }} />
              Evolução na carreira até o topo (final - inicial)
            </span>
          </>
        )}
        <span>
          <span className="legend-dot" style={{ background: '#b91c1c' }} />
          Linha de corte ({formatBRL(criterioMinimo)})
        </span>
      </div>
    </section>
  );
}
