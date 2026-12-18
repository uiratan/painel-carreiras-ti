export type CarreiraId =
  | 'fiscal'
  | 'controle'
  | 'tribunais'
  | 'legislativa'
  | 'financeira'
  | 'agencias';

export type TipoTI = 'cargo_ti' | 'area_ti' | 'graduacao_aceita' | 'sem_ti_confirmado';
export type Regime = 'vencimento_gratificacoes' | 'subsidio' | 'clt';
export type GrauFonte = 'edital' | 'lei' | 'compilacao' | 'noticia';
export type SituacaoConcurso =
  | 'aberto'
  | 'em_andamento'
  | 'homologado'
  | 'previsto'
  | 'autorizado'
  | 'suspenso'
  | 'sem_previsao';

export interface Perfil {
  atualizadoEm: string;
  foco: string;
  criterioMinimo: number;
  mestrado: boolean;
  doutorado: boolean;
  especializacoes: number;
  horasQualificacao: number;
  cursos60h: number;
  cursos120h: number;
  certificacoes: number;
  filhos0a6: number;
  carreirasInteresse: CarreiraId[];
  carreirasDescartadas: string[];
}

export interface Carreira {
  id: CarreiraId;
  nome: string;
  resumo: string;
  leisGerais: string[];
  notas: string;
}

export interface ComponenteRemuneracao {
  nome: string;
  valor: number | null;
  tipo: 'fixo' | 'variavel' | 'condicional';
  nota?: string;
}

export interface Auxilio {
  nome: string;
  tipo: 'alimentacao' | 'refeicao' | 'pre_escolar' | 'saude' | 'transporte' | 'outro';
  valor: number | null;
  porFilho: boolean;
  entraNoTotalPadrao: boolean;
  fonteGrau?: GrauFonte;
}

export interface RegraAdicional {
  tipo: 'nenhum' | 'multiplo_vr' | 'percentual_base' | 'pontos' | 'valor_fixo';
  base?: number;
  baseDescricao?: string;
  valorReferencia?: number;
  mestradoVR?: number;
  doutoradoVR?: number;
  especializacaoVR?: number;
  mestradoAbsorveEsp?: boolean;
  capacitacaoVRPor120h?: number;
  capacitacaoMaxAcoes?: number;
  certificacaoVR?: number;
  certificacaoMax?: number;
  mestradoPct?: number;
  doutoradoPct?: number;
  especializacaoPct?: number;
  especializacaoMax?: number;
  certificacaoPct?: number;
  treinamento60hPct?: number;
  treinamento60hMax?: number;
  treinamento120hPct?: number;
  treinamento120hMax?: number;
  tetoPct?: number;
  acumulativoTitulos?: boolean;
  pctPorPonto?: number;
  graduacao1Pontos?: number;
  especializacao1Pontos?: number;
  mestradoPontos?: number;
  doutoradoPontos?: number;
  cursos60hAtivo?: boolean;
  mestradoValor?: number;
  doutoradoValor?: number;
  especializacaoValor?: number;
  ignoraTituloAnteriorIngresso?: boolean;
  dependeRegulamentacao?: boolean;
  ressalva?: string;
}

export interface Fonte {
  grau: GrauFonte;
  descricao: string;
  url?: string;
  dataLeitura: string;
}

export interface EvolucaoCarreira {
  estrutura: string;
  padraoInicial?: string;
  padraoFinal?: string;
  intersticio?: string;
  anosMinimosTopo: number | null;
  regras: string;
  mestradoImpacto?: string;
  vigenciaTabela?: string;
}

export interface Cargo {
  id: string;
  carreira: CarreiraId;
  subgrupo: string;
  orgao: string;
  uf: string | null;
  cargo: string;
  tipoTI: TipoTI;
  regime: Regime;
  jornadaHoras: number | null;
  lei: string;
  ingresso: number | null;
  topo: number | null;
  evolucao?: EvolucaoCarreira;
  componentes: ComponenteRemuneracao[];
  auxilios: Auxilio[];
  adicionais: RegraAdicional;
  fonte: Fonte;
  situacaoConcurso: SituacaoConcurso;
  notas: string;
  pendencias: string[];
}

export interface Concurso {
  id: string;
  cargoId: string;
  carreira: CarreiraId;
  orgao: string;
  banca: string | null;
  edital: string;
  vagasTI: number | null;
  situacao: SituacaoConcurso;
  inscricaoFim: string | null;
  dataProva: string | null;
  validadeAte: string | null;
  notas: string;
  fonteGrau: GrauFonte;
}

export interface Pendencia {
  id: string;
  carreira: CarreiraId;
  orgao: string;
  descricao: string;
  tipo: 'fato_futuro' | 'fonte_primaria' | 'nao_lido' | 'variavel';
  prioridade: 'alta' | 'media' | 'baixa';
  resolvida: boolean;
}

export interface ResultadoCalculo {
  cargo: Cargo;
  ingresso: number;
  adicionalPerfil: number;
  comPerfil: number;
  auxiliosFixos: number;
  auxiliosFilhos: number;
  totalComAuxilios: number;
  variavelPotencial: number;
  temVariavelSemValor: boolean;
  passaNoCargo: boolean;
  passaComPerfil: boolean;
  passaNoTotal: boolean;
  ressalvaAdicional?: string;
  adicionalExcluidoPorRegra: boolean;
}
