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
  notas: string;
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
  verificadoEm: string;
}

export interface Pendencia {
  id: string;
  cargoId?: string;
  carreira: CarreiraId;
  orgao: string;
  descricao: string;
  tipo: 'fato_futuro' | 'fonte_primaria' | 'nao_lido' | 'variavel';
  prioridade: 'alta' | 'media' | 'baixa';
  resolvida: boolean;
  verificadoEm: string;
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
  situacao: SituacaoConcurso;
}

export type SeloTRT = 'edital' | 'ato_oficial' | 'transparencia' | 'csjt_cnj' | 'calculo';

export interface FonteTRT {
  url: string;
  selo: SeloTRT;
  descricao?: string;
  consultadoEm?: string;
  pagina?: string;
}

export interface MetricaTRT<T> {
  valor: T | null;
  fonte: FonteTRT | null;
  data?: string | null;
  periodo?: string | null;
  detalhe?: string | null;
}

export interface UltimoConcursoTRT {
  ano: number | null;
  edital: string | null;
  banca: string | null;
  especialidade: string | null;
  vagasTI: number | null;
  cadastroReserva: boolean | null;
  homologacao: string | null;
  validadeAte: string | null;
  prorrogado: boolean | null;
  situacao: 'vigente' | 'expirado' | 'em_andamento' | null;
  fonte: FonteTRT | null;
}

export interface PontoAnexoIV {
  ref: string;
  ocupados: number;
  naoEstaveis: number;
  vagos: number;
  total: number;
  padrao13: number | null;
  aposentados: number | null;
  consistente: boolean;
}

/** Itens de pessoal de TIC do iGovTIC-JUD 2026; respostas nulas indicam item sem resposta válida. */
export interface TicIgov2026 {
  item171: string | null;
  nota171: number | null;
  item172: string | null;
  nota172: number | null;
  item173: string | null;
  nota173: number | null;
  notaPergunta17: number | null;
  fonte: FonteTRT;
}

/** Números de TIC declarados no Relatório de Gestão; "TIC" soma Analista e Técnico, salvo em analistaTI. */
export interface TicRelatorioGestao {
  dataBase?: string | null;
  vagosTIC?: number | null;
  quadroTIC?: number | null;
  servidoresTIC?: number | null;
  necessarios?: number | null;
  deficit?: number | null;
  /** Déficit informado só em percentual do mínimo necessário. */
  deficitPct?: number | null;
  analistaTI?: { ocupados?: number | null; vagos?: number | null } | null;
  saidas?: number | null;
  forcaTrabalhoTotal?: number | null;
  forcaTrabalhoMinima?: number | null;
}

/** Perguntas 9 a 15 do iGovTIC-JUD 2024 (CNJ), última base que publica quantitativos de TIC por órgão. */
export interface TicIgov2024 {
  quadroTIC: number | null;
  necessarios: number | null;
  /** Inclui servidores de TIC em cargos comissionados. */
  ocupados: number | null;
  vagos: number | null;
  usuariosInternos: number | null;
  turtic: number | null;
  observacao: string | null;
  periodo: string;
  fonte: FonteTRT;
}

export interface ProvimentoLOA {
  ano: number;
  autorizacoes: number | null;
  motivo?: string;
  fonte: FonteTRT | null;
}

export interface CriacaoCargosTI {
  pl: string;
  analistaTI: number;
  tecnicoTI?: number;
  situacao: string;
  fonte: FonteTRT | null;
}

export interface ProximoConcursoTRT {
  situacao: SituacaoConcurso;
  descricao: string;
  concursoId?: string;
  fonte: FonteTRT | null;
}

export interface Tribunal {
  id: string;
  numero: number;
  nome: string;
  uf: string[];
  sede: string;
  ultimoConcurso: UltimoConcursoTRT | null;
  nomeadosTI: MetricaTRT<number>;
  vacanciasTI: MetricaTRT<number> & { anos?: Record<string, number> };
  cargosVagosTI: MetricaTRT<number>;
  quadroOcupadoTI: MetricaTRT<number>;
  nomeacoesTIPorAno: MetricaTRT<Record<string, number>>;
  participacaoTINomeacoes: MetricaTRT<number>;
  proximoConcurso: ProximoConcursoTRT;
  provimentoLOA: ProvimentoLOA[];
  ktlFtsJud: MetricaTRT<number> & { exercicio?: number };
  cargosVagosTotal: MetricaTRT<number>;
  criacaoCargosTI: CriacaoCargosTI | null;
  analistasAnexoIV: { serie: PontoAnexoIV[]; fonte: FonteTRT };
  ticIgov2026?: TicIgov2026;
  ticRelatorioGestao?: MetricaTRT<TicRelatorioGestao>;
  ticIgov2024?: TicIgov2024;
  notas: string[];
  lacunas: string[];
}

export interface ProvimentoCSJT {
  ano: number;
  lei: string;
  totalJT: number;
  totalTST: number;
  totalTRTs: number;
  criterio: string;
  excluidosPorPL: string[];
  observacoes: string;
  fonte: FonteTRT | null;
  simulacao: { ano: number; totalTRTs: number | null; nota: string; fonte?: FonteTRT | null };
}

export interface DadosTRTs {
  atualizadoEm: string;
  cargo: string;
  provimentoCSJT: ProvimentoCSJT;
  tribunais: Tribunal[];
}

export type SeloEdital = 'edital' | 'ato_oficial' | 'banca' | 'noticia' | 'calculo';

export interface FonteEdital {
  url: string | null;
  selo: SeloEdital;
  descricao?: string;
  consultadoEm?: string;
}

export interface TemaEdital {
  id: string;
  nome: string;
  grupo: string;
}

export interface RetificacaoEdital {
  numero: string;
  data: string;
  resumo: string;
  afetaTI: boolean;
  fonte: FonteEdital | null;
}

export interface ProvaParte {
  questoes: number;
  peso: number;
}

export interface Edital {
  id: string;
  tribunal: string;
  tribunalNome: string;
  tribunalId: string | null;
  ramo: string;
  uf: string[];
  banca: string;
  edital: string;
  publicacao: string;
  fonte: FonteEdital;
  retificacoes: RetificacaoEdital[];
  cargo: {
    codigo: string;
    nome: string;
    requisito: string;
    vagas: string;
    remuneracaoInicial: number;
    taxa: number;
    lotacao: string;
  };
  cronograma: {
    inscricaoInicio: string;
    inscricaoFim: string;
    prova: string | null;
    turno: string | null;
    cidades: string[];
  };
  prova: {
    gerais: ProvaParte;
    especificos: ProvaParte;
    duracaoMin: number;
    notaMinima: number;
    notaMinimaCotas: number;
    discursiva: {
      tipo: string;
      linhas: string;
      tema: string;
      limiteCorrecaoAC: number | null;
    };
    desempate: string[];
  };
  cotas: {
    pcd: number | null;
    negros: number | null;
    indigenas: number | null;
    quilombolas: number | null;
    trans: number | null;
  };
  validadeAnos: number;
  prorrogavel: boolean;
  aproveitamento: boolean;
  inscritos: { valor: number; data: string; fonte: FonteEdital | null } | null;
  conteudo: { gerais: string[]; especificos: string[] };
  notas: string[];
}

export interface DadosEditais {
  atualizadoEm: string;
  escopo: string;
  temasGerais: TemaEdital[];
  temas: TemaEdital[];
  editais: Edital[];
}
