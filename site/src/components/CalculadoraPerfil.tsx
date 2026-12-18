import type { Perfil } from '../lib/types';
import { formatBRL } from '../lib/calculo';

interface Props {
  perfil: Perfil;
  incluirRessalvas: boolean;
  onChange: (novo: Perfil) => void;
  onToggleRessalvas: (v: boolean) => void;
  onReset: () => void;
}

export function CalculadoraPerfil({
  perfil,
  incluirRessalvas,
  onChange,
  onToggleRessalvas,
  onReset,
}: Props) {
  const setNum = (key: keyof Perfil, raw: string, min = 0, max = 50) => {
    const val = Math.max(min, Math.min(max, Number(raw) || 0));
    onChange({ ...perfil, [key]: val });
  };

  return (
    <section className="card" aria-label="Calculadora do perfil">
      <div className="card-header">
        <div>
          <h2 className="card-title">Calculadora do perfil</h2>
          <p className="card-subtitle">
            Altere titulação, cursos, certificações e filhos para recalcular todas as carreiras pela lei de cada uma.
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={onReset}>
          Restaurar perfil padrão
        </button>
      </div>

      <div className="calc-grid">
        <div className="calc-field">
          <label>Titulação</label>
          <label className={`toggle-chip ${perfil.mestrado ? 'checked' : ''}`}>
            <input
              type="checkbox"
              checked={perfil.mestrado}
              onChange={(e) => onChange({ ...perfil, mestrado: e.target.checked })}
            />
            Mestrado
          </label>
        </div>

        <div className="calc-field">
          <label>&nbsp;</label>
          <label className={`toggle-chip ${perfil.doutorado ? 'checked' : ''}`}>
            <input
              type="checkbox"
              checked={perfil.doutorado}
              onChange={(e) => onChange({ ...perfil, doutorado: e.target.checked })}
            />
            Doutorado
          </label>
        </div>

        <div className="calc-field">
          <label htmlFor="inp-esp">Especializações (360h)</label>
          <input
            id="inp-esp"
            type="number"
            min={0}
            max={3}
            value={perfil.especializacoes}
            onChange={(e) => setNum('especializacoes', e.target.value, 0, 3)}
          />
        </div>

        <div className="calc-field">
          <label htmlFor="inp-60h">Cursos de 60h (Senado)</label>
          <input
            id="inp-60h"
            type="number"
            min={0}
            max={20}
            value={perfil.cursos60h}
            onChange={(e) => setNum('cursos60h', e.target.value, 0, 20)}
          />
        </div>

        <div className="calc-field">
          <label htmlFor="inp-120h">Cursos de 120h (PJU / MPU)</label>
          <input
            id="inp-120h"
            type="number"
            min={0}
            max={5}
            value={perfil.cursos120h}
            onChange={(e) => setNum('cursos120h', e.target.value, 0, 5)}
          />
        </div>

        <div className="calc-field">
          <label htmlFor="inp-cert">Certificações (PJU / TCU)</label>
          <input
            id="inp-cert"
            type="number"
            min={0}
            max={5}
            value={perfil.certificacoes}
            onChange={(e) => setNum('certificacoes', e.target.value, 0, 5)}
          />
        </div>

        <div className="calc-field">
          <label htmlFor="inp-filhos">Filhos 0 a 6 anos (pré-escolar)</label>
          <input
            id="inp-filhos"
            type="number"
            min={0}
            max={5}
            value={perfil.filhos0a6}
            onChange={(e) => setNum('filhos0a6', e.target.value, 0, 5)}
          />
        </div>

        <div className="calc-field">
          <label htmlFor="inp-corte">Linha de corte (R$)</label>
          <input
            id="inp-corte"
            type="number"
            min={0}
            max={60000}
            step={1000}
            value={perfil.criterioMinimo}
            onChange={(e) => setNum('criterioMinimo', e.target.value, 0, 60000)}
          />
        </div>
      </div>

      <div className="calc-footer">
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={incluirRessalvas}
            onChange={(e) => onToggleRessalvas(e.target.checked)}
          />
          Incluir adicionais com vedação a título anterior ao ingresso (ex.: TCE-RN, LC 185/2000 art. 26-D § 5º)
        </label>
        <span>
          Critério ativo: <strong>{formatBRL(perfil.criterioMinimo)}</strong> · Valores mensais brutos (sem 13º, férias, saúde nem parcelas variáveis).
        </span>
      </div>
    </section>
  );
}
