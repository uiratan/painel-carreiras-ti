#!/usr/bin/env python3
"""Migra data/ para o contrato em que a situação do concurso vive só em concursos.json.

- concursos.json: todo concurso passa a ter `cargoId` (string) apontando para um cargo;
  o antigo `cargoIds` (lista) é desfeito, e o concurso da RFB vira um por cargo.
- cargos com situação diferente de 'sem_previsao' e sem concurso ganham um registro
  em concursos.json; o texto de `notas` que trata do concurso vai para ele.
- cargos.json perde `situacaoConcurso` e `pendencias`; as pendências viram registros
  em pendencias.json com `cargoId`, deduplicadas contra as existentes.

A migração é de uso único: se os dados já estiverem no contrato novo, o script não
altera nada. Mantém a formatação dos JSONs (indent=2, ensure_ascii=False).

Uso:
    python3 scripts/normalizar_dados.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DATA = RAIZ / "data"
HOJE = "2026-12-18"

ORDEM_CONCURSO = [
    "id", "cargoId", "carreira", "orgao", "banca", "edital", "vagasTI", "situacao",
    "inscricaoFim", "dataProva", "validadeAte", "notas", "fonteGrau",
]
ORDEM_PENDENCIA = ["id", "cargoId", "carreira", "orgao", "descricao", "tipo", "prioridade", "resolvida"]
ATIVAS = ["aberto", "em_andamento", "autorizado", "previsto"]
SEM_EDITAL = "Edital não registrado no levantamento"
SEM_DADOS = "Situação herdada do cargo; edital, banca, datas e validade ainda não registrados no levantamento."


def ler(nome: str):
    return json.loads((DATA / f"{nome}.json").read_text(encoding="utf-8"))


def gravar(nome: str, dados) -> None:
    texto = json.dumps(dados, ensure_ascii=False, indent=2) + "\n"
    (DATA / f"{nome}.json").write_text(texto, encoding="utf-8")


def ordenar(reg: dict, ordem: list[str]) -> dict:
    extra = [k for k in reg if k not in ordem]
    if extra:
        sys.exit(f"Campos inesperados em {reg.get('id')}: {extra}")
    return {k: reg[k] for k in ordem if k in reg}


def concurso(id_, cargo_id, orgao, situacao, *, banca=None, edital=SEM_EDITAL, vagas=None,
             inscricao_fim=None, prova=None, validade=None, notas=SEM_DADOS):
    return {
        "id": id_, "cargoId": cargo_id, "orgao": orgao, "banca": banca, "edital": edital,
        "vagasTI": vagas, "situacao": situacao, "inscricaoFim": inscricao_fim,
        "dataProva": prova, "validadeAte": validade, "notas": notas,
    }


# Concursos criados para cargos cuja situação antiga não tinha registro em concursos.json.
NOVOS_CONCURSOS = [
    concurso("conc-tcepe-analista-2025", "tce-pe-analista-ti", "TCE-PE", "homologado",
             banca="FGV", edital="Edital 01/2025",
             notas="Analista de Controle Externo – TI homologado em 01/09/2026 (mesmo edital do Auditor TI, conc-tcepe-2025)."),
    concurso("conc-tcepr", "tce-pr-auditor-ti", "TCE-PR", "homologado"),
    concurso("conc-tcmrj", "tcm-rj-auditor-ti", "TCM-RJ", "previsto"),
    concurso("conc-tcdf-2024", "tcdf-auditor-ti", "TCDF", "homologado",
             banca="Cebraspe", edital="Concurso 2024", vagas=3,
             notas="3 vagas de TI + CR, validade prorrogada. O edital de 2026 (prova em 22/11/2026) é só para Analista Administrativo."),
    concurso("conc-tcepi", "tce-pi-auditor-ti", "TCE-PI", "homologado"),
    concurso("conc-tcers-2025", "tce-rs-auditor-ti", "TCE-RS", "homologado",
             banca="Cebraspe", edital="Edital 1/2025", vagas=5, validade="2028-06-16",
             notas="5 vagas de TI. Homologado em 16/06/2026, validade de 2 anos (data final por cálculo)."),
    concurso("conc-tcerr", "tce-rr-auditor-ti", "TCE-RR", "homologado"),
    concurso("conc-tcmsp", "tcm-sp-auditor-ti", "TCM-SP", "homologado"),
    concurso("conc-tcern-2026", "tce-rn-auditor-ti", "TCE-RN", "homologado", prova="2026-04-11",
             notas="Prova em 11/04/2026, homologado em 11/08/2026, nomeações em 09/2026."),
    concurso("conc-tcems", "tce-ms-auditor-ti", "TCE-MS", "homologado"),
    concurso("conc-tcemg-2025", "tce-mg-auditor-ti", "TCE-MG", "homologado",
             banca="Cebraspe", edital="Edital 1/2025", vagas=10, prova="2026-01-25",
             notas="10 vagas. Prova em 25/01/2026, homologado em 05/2026."),
    concurso("conc-tcero", "tce-ro-analista-ti", "TCE-RO", "homologado"),
    concurso("conc-tceam", "tce-am-auditor-ti", "TCE-AM", "autorizado"),
    concurso("conc-tceto-2022", "tce-to-auditor", "TCE-TO", "homologado",
             banca="FGV", edital="Concurso 2022", validade="2027-02-10",
             notas="Concurso FGV 2022 válido até 10/02/2027."),
    concurso("conc-tcepa-2024", "tce-pa-auditor-ti", "TCE-PA", "homologado",
             banca="FGV", edital="Concurso 2024", notas="Validade prorrogada."),
    concurso("conc-tceap", "tce-ap-analista-ti", "TCE-AP", "autorizado"),
    concurso("conc-tceac", "tce-ac-analista-ti", "TCE-AC", "homologado"),
    concurso("conc-tcese", "tce-se-auditor-ti", "TCE-SE", "previsto"),
    concurso("conc-tcepb-2027", "tce-pb-sem-ti", "TCE-PB", "previsto",
             edital="Previsto para 2027 (sem edital)",
             notas="Previsto para 2027. O TCE-PB não tem cargo efetivo de TI."),
    concurso("conc-cvm-2024", "cvm-inspetor-ti", "CVM", "homologado",
             banca="FGV", edital="Concurso 2024", vagas=10, validade="2028-11",
             notas="10 vagas de TI. Portal oficial da CVM (gov.br/cvm) confirma a prorrogação da validade até novembro de 2028."),
    concurso("conc-stn-pedido-2026", "stn-auditor-ti", "Tesouro Nacional (STN)", "previsto",
             edital="Pedido de 120 vagas ao MGI (maio/2026), sem autorização",
             notas="Edital 1/2024 (FGV, 13 vagas TI) venceu em 27/09/2026. Pedido de 120 vagas enviado ao MGI em maio/2026, sem autorização."),
    concurso("conc-finep-2023", "finep-analista-ti", "Finep", "homologado",
             edital="Concurso 2023 (prorrogado pelo Edital 11/2026, DOU 15/05/2026)", validade="2028-05-21",
             notas="Concurso 2023 prorrogado até 21/05/2028 (Edital 11/2026, DOU 15/05/2026)."),
    concurso("conc-serpro-2023", "serpro-analista-ti", "Serpro", "homologado",
             edital="Concurso 2023 (prorrogado pelo Edital 13)", validade="2027-11-16",
             notas="Concurso 2023 prorrogado até 16/11/2027 (Edital 13)."),
    concurso("conc-banrisul-2025", "banrisul-tecnico-ti-ns", "Banrisul", "homologado",
             banca="Cebraspe", edital="Edital 1/2025", vagas=100,
             notas="100 vagas de TI, 30h CLT; graduação em TI ou qualquer área + pós-graduação de 360h em TI."),
    concurso("conc-basa-2024", "basa-tecnico-cientifico-ti", "Banco da Amazônia (BASA)", "homologado",
             edital="Edital 2024", vagas=20, validade="2027-01-06",
             notas="20 vagas + 100 CR de TI, lotação em Belém. Válido até 06/01/2027."),
    concurso("conc-agencias-adm-2026", "agencias-analista-adm", "Anatel e Anac", "previsto",
             edital="Pedidos aguardando autorização do MGI",
             notas="Pedidos de 2026 de Anatel (60 vagas) e Anac (107 vagas) aguardam autorização do MGI."),
    concurso("conc-sefazal", "sefaz-al-auditor", "SEFAZ-AL", "em_andamento"),
    concurso("conc-sefazpe", "sefaz-pe-auditor", "SEFAZ-PE", "homologado"),
    concurso("conc-sefazpr", "sefaz-pr-auditor", "SEFAZ-PR", "homologado"),
    concurso("conc-sefazba", "sefaz-ba-auditor", "SEFAZ-BA", "previsto"),
    concurso("conc-tjgo", "tjgo-analista-sistemas", "TJGO", "homologado"),
    concurso("conc-iss-bh", "iss-bh-auditor", "ISS-BH", "homologado"),
    concurso("conc-iss-aracaju", "iss-aracaju-auditor-ti", "ISS-Aracaju", "homologado"),
    concurso("conc-iss-fortaleza", "iss-fortaleza-auditor", "ISS-Fortaleza", "homologado"),
    concurso("conc-alep", "alep-analista-ti", "ALEP (PR)", "homologado"),
    concurso("conc-arsp-es", "arsp-es-especialista", "ARSP-ES", "homologado"),
    concurso("conc-iss-cuiaba-2024", "iss-cuiaba-auditor-ti", "ISS-Cuiabá", "em_andamento",
             banca="FGV", edital="Edital 01/2024",
             notas="Edital informava remuneração inicial \"até R$ 21.980,47\" (VB + produtividade + esforço coletivo, sem a verba indenizatória)."),
]

# Campos corrigidos em concursos existentes.
AJUSTES_CONCURSO = {
    "conc-tcepe-2025": {
        "notas": "Reaplicação em 30/08/2026. Auditor TI: resultado final em 08/12/2026, só CR, homologação pendente. Analista TI em conc-tcepe-analista-2025.",
    },
    "conc-trt23-2026": {
        "notas": "Código 07, Analista Judiciário – Apoio Especializado – Tecnologia da Informação, só cadastro de reserva; remuneração inicial R$ 16.040,88. Edital de abertura publicado no DOU em 16/12/2026; inscrições de 11/01 a 12/02/2027 (ainda não iniciadas em 18/12/2026), prova em Cuiabá e resultado final previsto para 24/11/2027. Fonte: https://www.concursosfcc.com.br/concursos/trt23126/index.html",
    },
    "conc-banestes-2026": {
        "edital": "Edital nº 01/2027 (nível superior, DOE-ES 11/11/2026)",
        "notas": "Cadastro de 475 vagas de TI (440 Desenvolvimento de Sistemas, 20 Segurança da Informação, 15 Suporte e Infraestrutura), 30h, lotação em Vitória. Inscrições de 12/11 a 11/12/2026, prova em 21/02/2027. O Edital 01/2026 é o de nível médio.",
    },
    "conc-sefazmt-2026": {
        "edital": "Edital 001/2025 (DOE 19/12/2025)",
        "notas": "30 vagas, 40h, qualquer graduação. Concurso suspenso em 2026.",
    },
    "conc-bndes-2024": {
        "notas": "Válido até 30/01/2027, prorrogável uma vez por 2 anos. O BNDES confirmou não ter feito novo concurso em 2025/2026; novo edital em estudo é de nível médio.",
    },
    "conc-rfb-2026": {
        "notas": "Portaria MGI 5.505/2026: 30 vagas de Auditor-Fiscal (as 116 de Analista-Tributário estão em conc-rfb-at-2026). Contrato com a FGV formalizado em 07/12/2026; conteúdos provisórios divulgados em 27/11/2026. Edital até 03/01/2027.",
    },
}

CONCURSO_RFB_ANALISTA = {
    "id": "conc-rfb-at-2026",
    "cargoId": "rfb-analista-tributario",
    "notas": "Portaria MGI 5.505/2026: 116 vagas de Analista-Tributário (as 30 de Auditor-Fiscal estão em conc-rfb-2026). Contrato com a FGV formalizado em 07/12/2026; conteúdos provisórios divulgados em 27/11/2026. Edital até 03/01/2027.",
}

# Notas dos cargos sem o trecho que agora vive no concurso.
NOTAS_CARGO = {
    "senado-analista-ti": "Lei 15.350/2026 prevê vencimento S36 em R$ 13.394,05 (07/2027), R$ 17.157,78 (07/2028) e R$ 18.383,18 (07/2029).",
    "camara-analista-ti": "Pró-Saúde exige contribuição do titular (29 a 33 anos: R$ 431,60; Res. 2/2025). Pré-escolar varia por estado (DF 1.364,92; MG/RJ/SP 1.284,50; PR/RS/SC 1.175,22).",
    "cgu-auditor-ti": "Qualquer graduação.",
    "tce-pe-auditor-ti": "",
    "tce-pe-analista-ti": "",
    "tcdf-auditor-ti": "",
    "tce-sp-auditor-ti": "Total citado com saúde: R$ 24.146,20.",
    "tce-rs-auditor-ti": "Auxílio-refeição não localizado.",
    "tce-ma-auditor-ti": "",
    "tce-es-temp-ti": "PROCESSO ATUAL É TEMPORÁRIO (PSS 2/2026, contrato de 36 meses, sem progressão), 40h. Remuneração fixa R$ 17.645,21 + alimentação R$ 2.217,82 = R$ 19.863,03 (abaixo de R$ 20 mil por R$ 137); + creche R$ 1.194,94/filho, saúde variável e bonificação anual por desempenho (LC 994/2022). O topo de R$ 34.498,27 (Nível III, Ref. 15) é da carreira EFETIVA de Auditor de Controle Externo e não é alcançável pelo contratado temporário.",
    "tce-rn-auditor-ti": "Auxílio-saúde por faixa etária (Res. 27/2023) não lido. Analista Administrativo TI tem ingresso de R$ 11.016,92.",
    "tce-mg-auditor-ti": "O Edital 1/2025 citava R$ 12.502,85; a confirmação de TC-59 como padrão de ingresso veio de notícia.",
    "tce-to-auditor": "Topo F5 R$ 51.443,20 pela tabela, mas são 29 avanços de 2 anos.",
    "tce-pa-auditor-ti": "",
    "tce-sc-auditor-ti": "",
    "tce-pb-sem-ti": "Sem cargo efetivo de TI. Ingresso fixo de R$ 21.863,51 (VB + representação + GCEX), acima de R$ 20 mil.",
    "bc-auditor-ti": "Cargo renomeado de Analista para Auditor pela Lei 15.141/2025.",
    "cvm-inspetor-ti": "Carreira nova de Inspetor Federal do Mercado de Capitais (Lei 15.141/2025, Anexo XCVI). Auxílio-alimentação Executivo Federal: 1.192,00 (confirmar aplicação).",
    "susep-analista-ti": "Qualquer graduação.",
    "stn-auditor-ti": "",
    "bndes-analista-ti": "ACT 2026–2028 assinado e NPCS atualizado na data-base set/2026 (vigente até 31/08/2027 — portal bndes.gov.br atualizado em 18/11/2026). Valor registrado (R$ 21.869,76 + alimentação/refeição R$ 2.999,83 = R$ 24.869,59) refere-se ao piso pós-ACT anterior; reajuste de set/2026 eleva ainda mais acima de R$ 20 mil.",
    "finep-analista-ti": "ATUALIZADO pela tabela oficial PCE 01/09/2025 (finep.gov.br): Analista J-1 subiu de 16.776,59 (edital 2023) -> 17.555,02 (set/2024, +4,64%) -> 18.552,15 (set/2025, +5,68%). Agora passa de R$ 20 mil mesmo SEM mestrado somando alimentação/refeição (21.024,75), e com mestrado (piso do edital 1.553,39) já passa de 20 mil antes dos auxílios (20.105,54; total 22.578,14).",
    "dataprev-analista-ti": "Tabela oficial (mai/2026): ingresso R$ 10.685,44 (nível 430 + adicional de atividade) e topo do cargo R$ 24.821,10 (nível 461 + adicional). Topo acima de R$ 20 mil, mas só com promoções por mérito ao longo de décadas. Benefícios do edital: ticket R$ 1.357,20, pré-escolar até R$ 1.758,35, reembolso de saúde, Prevdata, PLR e GVR.",
    "serpro-analista-ti": "FAQ oficial do concurso 2023 confirma que a gratificação de 15% incide por fora sobre o nominal da tabela PGCS (antes de mai/2026: 9.121,02 + 1.368,15 = 10.489,17; em mai/2026 com +5,11%: 9.587,10 + 1.438,07 = 11.025,17). Topo PGCS 122-8B: 24.705,50. Longe de R$ 20 mil no ingresso.",
    "banestes-analista-ti": "Ingresso R$ 6.393,38 + refeição R$ 1.283,04 + cesta R$ 1.045,64, muito abaixo de R$ 20 mil.",
    "banrisul-tecnico-ti-ns": "Lido no Edital 1/2025 Cebraspe: R$ 5.012,25 + R$ 835,38 (1/6 semestral) + R$ 1.284,24 cesta + R$ 1.110,12 refeição = R$ 8.241,99 (+ PLR). Banrisul não publica a tabela do PCFS. Muito abaixo de R$ 20 mil.",
    "basa-tecnico-cientifico-ti": "Auxílios do edital: refeição R$ 1.060,88, cesta R$ 835,99, creche R$ 549,29. Tabela do PCS 2026 (TI) não publicada pelo banco.",
    "agencias-especialista": "Passa de R$ 20 mil apenas na classe B padrão II (R$ 20.349,93, mínimo 6 anos pela regra de 1 ano/padrão + 5 anos de experiência na promoção A->B). Em 2024 houve TI na Anvisa (Área 4, 3 vagas), ANM (15 vagas TI + 2 Cargo 21) e Anatel (Ciência de Dados, 15 vagas, qualquer graduação). Curso de formação obrigatório.",
    "agencias-analista-adm": "Passa de R$ 20 mil apenas na classe B padrão V (R$ 20.211,66; B-IV é R$ 19.693,10), cerca de 9 anos no mínimo.",
    "rfb-auditor-fiscal": "Tabela Lei 15.367/2026 (efeitos 01/04/2026). Bônus de eficiência (Lei 13.464/2017): 0% nos primeiros 12 meses, 50% de 12–24m, 75% de 24–36m, 100% depois (fora da soma de ingresso).",
    "rfb-analista-tributario": "Tabela Lei 15.367/2026 (efeitos 01/04/2026). Bônus de eficiência na proporção de 0,6 do auditor (0% nos primeiros 12 meses).",
    "sefaz-mt-auditor": "Remuneração inicial de R$ 32.971,87 confirmada no edital oficial (DOE 19/12/2025). LC 596/2017 confirma Verba Indenizatória mensal de R$ 3.000 a R$ 7.000 vinculada a metas de receita (variável fora da soma fixa).",
    "tjsp-analista-sistemas": "Tabela oficial de 01/03/2026 elevou o inicial para 9.098,67 (o edital de 10/02/2025 trazia 8.108,80; topo 7R-CE: 11.883,52). Bem abaixo de R$ 20 mil.",
    "tjrj-analista-ti": "11 especialidades de TI (Sistemas, Infraestrutura, Segurança, IA, Dados, Negócios, Projetos, Gestão TIC). Bem abaixo de R$ 20 mil.",
    "tjrs-analista-ti": "Padrão A1 a C9 (14.596,28). Abaixo de R$ 20 mil.",
    "tjce-analista-ti": "Graduação na área de Informática, 40h. Bem abaixo de R$ 20 mil.",
}


def pend(id_, cargo_id, carreira, orgao, descricao, tipo, prioridade):
    p = {"id": id_, "cargoId": cargo_id, "carreira": carreira, "orgao": orgao,
         "descricao": descricao, "tipo": tipo, "prioridade": prioridade, "resolvida": False}
    if cargo_id is None:
        del p["cargoId"]
    return p


NOVAS_PENDENCIAS = [
    pend("pend-legislativa-senado-edital-2027", "senado-analista-ti", "legislativa", "Senado Federal",
         "Acompanhar o edital do novo concurso previsto para 2027 (concurso de 2022 válido até 06/2027).", "fato_futuro", "baixa"),
    pend("pend-controle-tcepe-auditor-tabela", "tce-pe-auditor-ti", "controle", "TCE-PE",
         "Confirmar a tabela de out/2026 e o auxílio-alimentação do Auditor de Controle Externo (TI) em fonte primária.", "fonte_primaria", "media"),
    pend("pend-controle-tcepe-analista-tabela", "tce-pe-analista-ti", "controle", "TCE-PE",
         "Confirmar a tabela de out/2026 e o auxílio-alimentação do Analista de Controle Externo (TI) em fonte primária.", "fonte_primaria", "media"),
    pend("pend-controle-tcmrj-aq", "tcm-rj-auditor-ti", "controle", "TCM-RJ",
         "Percentual do Adicional de Qualificação (AQ).", "fonte_primaria", "media"),
    pend("pend-controle-tcmrj-gdi", "tcm-rj-auditor-ti", "controle", "TCM-RJ",
         "Valor do ponto da GDI (ciclo regulamentado pela Res. TCMRio 143/2026).", "variavel", "baixa"),
    pend("pend-controle-tcdf-pre-escolar", "tcdf-auditor-ti", "controle", "TCDF",
         "Valor do auxílio pré-escolar em fonte primária.", "fonte_primaria", "baixa"),
    pend("pend-controle-tcepi-aq", "tce-pi-auditor-ti", "controle", "TCE-PI",
         "Confirmar o valor atual do AQ de mestrado (R$ 800 + 25% da Lei 7.710/2021 = R$ 1.000, cálculo).", "fonte_primaria", "media"),
    pend("pend-controle-tcmsp-anexo-ii", "tcm-sp-auditor-ti", "controle", "TCM-SP",
         "Ler o Anexo II da Lei SP 13.877/2004 (tempo e títulos por nível QTC).", "fonte_primaria", "baixa"),
    pend("pend-controle-tcmsp-auxilios", "tcm-sp-auditor-ti", "controle", "TCM-SP",
         "Auxílios alimentação (R$ 2.167,19) e refeição (~R$ 2.181,96) só em notícia; localizar o ato oficial.", "fonte_primaria", "media"),
    pend("pend-controle-tcerj-intersticio", "tce-rj-auditor-ti", "controle", "TCE-RJ",
         "Ler os interstícios entre índices/categorias da Lei RJ 4.787/2006 (arts. 6º ss.).", "fonte_primaria", "baixa"),
    pend("pend-controle-tcerj-aqf", "tce-rj-auditor-ti", "controle", "TCE-RJ",
         "Percentual de mestrado do AQF (Res. 251/2006).", "fonte_primaria", "media"),
    pend("pend-controle-tcern-saude", "tce-rn-auditor-ti", "controle", "TCE-RN",
         "Valor do auxílio-saúde por faixa etária (Res. 27/2023).", "fonte_primaria", "baixa"),
    pend("pend-controle-tcmba-auxilios", "tcm-ba-analista-sistema", "controle", "TCM-BA",
         "Levantar os auxílios do TCM-BA em fonte primária.", "fonte_primaria", "media"),
    pend("pend-controle-tceto-alimentacao", "tce-to-auditor", "controle", "TCE-TO",
         "Auxílio-alimentação de R$ 2.440,30 (Ato 104/2026) só em notícia; ler o ato oficial.", "fonte_primaria", "baixa"),
    pend("pend-controle-tcesc-topo", "tce-sc-auditor-ti", "controle", "TCE-SC",
         "Confirmar o valor exato de 20% do último nível na tabela oficial.", "fonte_primaria", "baixa"),
    pend("pend-controle-tcece-gdp", "tce-ce-analista-ti", "controle", "TCE-CE",
         "Conferir no DOE o valor atualizado da GDP (2019: R$ 1.051 / R$ 3.153).", "fonte_primaria", "media"),
    pend("pend-controle-tceal-classe-d", "tce-al-agente-ti", "controle", "TCE-AL",
         "Confirmar se a Classe D por mestrado pode ser concedida já no estágio probatório.", "fonte_primaria", "media"),
    pend("pend-controle-tceap-auxilios", "tce-ap-analista-ti", "controle", "TCE-AP",
         "Valores dos auxílios alimentação e saúde (art. 56).", "fonte_primaria", "media"),
    pend("pend-controle-tcese-auxilios", "tce-se-auditor-ti", "controle", "TCE-SE",
         "Auxílios alimentação (R$ 2.031,56) e saúde só em notícia; localizar o ato oficial.", "fonte_primaria", "baixa"),
    pend("pend-controle-tcemt-especialidade", "tce-mt-auditor", "controle", "TCE-MT",
         "Confirmar se o cargo de Auditor tem especialidade de TI (último concurso em 2011).", "fonte_primaria", "media"),
    pend("pend-tribunais-mpu-alimentacao", "mpu-analista-ti", "tribunais", "MPU",
         "Valor do auxílio-alimentação 2026 em fonte oficial.", "fonte_primaria", "media"),
    pend("pend-fiscal-rfb-edital", None, "fiscal", "Receita Federal",
         "Verificado em 17/12/2026: contrato com a FGV formalizado em 07/12/2026 (Portaria MGI 5.505/2026: 30 Auditor-Fiscal + 116 Analista-Tributário). Edital ainda não publicado; prazo-limite legal 03/01/2027.", "fato_futuro", "alta"),
    pend("pend-financeira-cvm-ingresso", "cvm-inspetor-ti", "financeira", "CVM",
         "Posicionamento de ingresso no Anexo XIII.", "fonte_primaria", "media"),
    pend("pend-financeira-cvm-auxilios", "cvm-inspetor-ti", "financeira", "CVM",
         "Confirmar os auxílios específicos da CVM (aplicação do auxílio-alimentação do Executivo Federal, R$ 1.192,00).", "fonte_primaria", "baixa"),
    pend("pend-financeira-susep-auxilios", "susep-analista-ti", "financeira", "Susep",
         "Confirmar os auxílios específicos da Susep.", "fonte_primaria", "baixa"),
    pend("pend-financeira-bndes-npcs", "bndes-analista-ti", "financeira", "BNDES",
         "Ler o PDF do NPCS data-base set/2026 (bndes.gov.br) para o valor após os reajustes de 2025/2026 e verificar a prorrogação da Seleção 2024 (vence em 30/01/2027).", "fonte_primaria", "media"),
    pend("pend-financeira-finep-tabela", "finep-analista-ti", "financeira", "Finep",
         "Tabela PCE reajustada em set/2026 não publicada em fonte primária (topo de dez/2026 marcado como cálculo); confirmar também se a gratificação de mestrado (R$ 1.553,39 no edital) foi reajustada nos ACTs 2024/2025.", "fonte_primaria", "media"),
    pend("pend-financeira-petrobras-tabela", "petrobras-analista-ti", "financeira", "Petrobras",
         "Tabelas de progressão (Anexos V) e RMNR reajustadas em set/2026 não publicadas em fonte primária (topo de dez/2026 marcado como cálculo); levantar também PLR e eventual adicional de título.", "fonte_primaria", "media"),
    pend("pend-financeira-dataprev-titulo", "dataprev-analista-ti", "financeira", "Dataprev",
         "Confirmar adicional de título no ACT e acompanhar a homologação do Edital 001/2026 (resultado previsto em 14/01/2027).", "fonte_primaria", "baixa"),
    pend("pend-financeira-serpro-ticket", "serpro-analista-ti", "financeira", "Serpro",
         "Confirmar o valor facial do tíquete-alimentação (24/mês + 24 em dezembro).", "fonte_primaria", "baixa"),
    pend("pend-agencias-pedidos-2027", "agencias-especialista", "agencias", "Agências Reguladoras",
         "Acompanhar os pedidos de concurso de 2027 (a ANTT citou TI no Voto DG 22/2026).", "fato_futuro", "baixa"),
    pend("pend-agencias-analista-pedidos", "agencias-analista-adm", "agencias", "Anatel e Anac",
         "Fonte primária dos pedidos de Anatel (60 vagas) e Anac (107 vagas), ainda sem autorização do MGI.", "fonte_primaria", "baixa"),
    pend("pend-fiscal-mt-retomada", "sefaz-mt-auditor", "fiscal", "SEFAZ-MT",
         "Acompanhar a retomada do Edital 001/2025 (suspenso em 2026).", "fato_futuro", "baixa"),
    pend("pend-fiscal-pi-tabela", "sefaz-pi-auditor", "fiscal", "SEFAZ-PI",
         "Confirmar a tabela publicada após a Lei 8.941/2026 (+5,6%) e o valor do decreto da indenização de transporte.", "fonte_primaria", "media"),
    pend("pend-fiscal-go-tabela", "sefaz-go-auditor", "fiscal", "SEFAZ-GO",
         "Confirmar no diário oficial de GO a tabela atualizada do A-01 (R$ 29.780,10 vem de compilação de jul/2026; o edital trouxe R$ 28.563,30).", "fonte_primaria", "media"),
    pend("pend-fiscal-to-promocao", "sefaz-to-auditor", "fiscal", "SEFAZ-TO",
         "Confirmar se a promoção pode ocorrer a partir de qualquer padrão (arts. 24–27 da Lei 1.609/2005) e o abate-teto no topo.", "fonte_primaria", "baixa"),
    pend("pend-fiscal-al-indenizacoes", "sefaz-al-auditor", "fiscal", "SEFAZ-AL",
         "Regulamentação da indenização de transporte e alimentação (Lei AL 9.945/2026).", "fato_futuro", "media"),
    pend("pend-fiscal-df-reajuste-2027", "sefaz-df-auditor", "fiscal", "SEFAZ-DF",
         "Verificar se houve lei distrital de reajuste da Auditoria Tributária com efeitos em 2027.", "fato_futuro", "baixa"),
    pend("pend-fiscal-es-tabela", "sefaz-es-auditor", "fiscal", "SEFAZ-ES",
         "Ler a tabela SEGER/ES com os 60 valores de referência após a Lei 12.788/2026.", "fonte_primaria", "baixa"),
    pend("pend-fiscal-pe-gratificacoes", "sefaz-pe-auditor", "fiscal", "SEFAZ-PE",
         "Confirmar o percentual vigente da Gratificação de Risco de Vida e o valor da GRG em 2026.", "fonte_primaria", "media"),
    pend("pend-fiscal-pr-af-a", "sefaz-pr-auditor", "fiscal", "SEFAZ-PR",
         "Confirmar o AF-A de ago/2026 e o valor das quotas de produtividade no diário oficial do PR.", "fonte_primaria", "media"),
    pend("pend-fiscal-pa-produtividade", "sefaz-pa-auditor", "fiscal", "SEFAZ-PA",
         "Número de quotas e valor da UPF-PA 2026 para estimar a produtividade.", "variavel", "baixa"),
    pend("pend-tribunais-tjrs-anexo-vi", "tjrs-analista-ti", "tribunais", "TJRS",
         "Conferir o Anexo VI da Lei 16.390/2025 no DOE/ALRS (lido só em compilação).", "fonte_primaria", "baixa"),
    pend("pend-fiscal-iss-sp-qpat", "iss-sp-auditor-ti", "fiscal", "ISS-SP",
         "Ler a decomposição fixa/variável da tabela QPAT de maio/2026 (Lei 18.463/2026) e os valores dos auxílios.", "fonte_primaria", "media"),
    pend("pend-tribunais-tjsc-gatic", "tjsc-analista-sistemas", "tribunais", "TJSC",
         "Confirmar os requisitos de concessão da GATIC (35%) e da Assistência Médico-Social.", "fonte_primaria", "media"),
]

REMOVER_PENDENCIAS = {
    "pend-controle-evolucao-tcmsp-tcerj",  # dividida em pend-controle-tcmsp-anexo-ii e pend-controle-tcerj-intersticio
    "pend-estatais-tabelas-carreira",  # dividida em pend-financeira-finep-tabela e pend-financeira-petrobras-tabela
}

# cargoId (e, quando preciso, nova descrição) das pendências existentes.
AJUSTES_PENDENCIA = {
    "pend-controle-tcu-gdae-aeq": {
        "cargoId": "tcu-auditor-ti",
        "descricao": "Resolução-TCU 381/2026: acompanhar ato posterior que eleve a GDAE acima de 40% e ato que confirme o início do pagamento do AEQ.",
    },
    "pend-legislativa-camara": {"cargoId": "camara-analista-ti"},
    "pend-financeira-bc": {
        "cargoId": "bc-auditor-ti",
        "descricao": "Verificado em 17/12/2026: Banco Central autorizado para 170 vagas (100 Auditor; Portaria MGI 5.508/2026), edital ainda não publicado (prazo-limite legal 03/01/2027). Confirmar se o edital abrirá área de TI.",
    },
    "pend-agencias-anpd": {
        "cargoId": "agencias-especialista",
        "descricao": "Verificado em 17/12/2026: contrato com o Cebraspe assinado em 01/12/2026 (50 vagas + 150 CR, provas nas 27 capitais). Edital ainda não publicado (previsto para dez/2026; prazo-limite 24/12/2026); confirmar os nomes das 4 especialidades.",
    },
    "pend-brb-tabela-2027": {"cargoId": "brb-analista-ti"},
    "pend-brb-analista-ti-topo": {"cargoId": "brb-analista-ti"},
    "pend-controle-tce-pr-2026": {"cargoId": "tce-pr-auditor-ti"},
    "pend-controle-tce-ms-2026": {
        "cargoId": "tce-ms-auditor-ti",
        "descricao": "Tabela oficial TCE-MS 2026 (Lei 6.562/2026, +3,81%), percentual de mestrado na Gratificação de Especialização (até 20%) e auxílios em fonte primária (hoje só em notícia).",
    },
    "pend-fiscal-ms-tabela-2026": {"cargoId": "sefaz-ms-auditor"},
    "pend-fiscal-rs-vb-ppe": {
        "cargoId": "sefaz-rs-auditor",
        "descricao": "Falta o VB isolado da Classe A em lei ou tabela oficial: R$ 11.596,46 só em notícia sobre o TR da FCC (a remuneração oficial de set/2026 do Tesouro RS, RHE3032P, traz só VB + PPE).",
    },
    "pend-fiscal-ap-anexo-iii": {"cargoId": "sefaz-ap-auditor"},
    "pend-fiscal-ac-ias": {"cargoId": "sefaz-ac-auditor"},
    "pend-fiscal-rn-upv-2026": {"cargoId": "sefaz-rn-auditor"},
    "pend-tribunais-tjpr-2026": {
        "cargoId": "tjpr-analista-sistemas",
        "descricao": "Ler o Anexo IIIa 2026 (BI TJPR) para confirmar AES-1/AES-12 após a Lei 23.389/2026 (4,39% desde 01/05/2026; valores atuais calculados), o valor atualizado da GIQF-T (Dec. Judiciário 583/2025) e o novo auxílio-alimentação (Dec. Judiciário 316/2026).",
    },
    "pend-tribunais-tjmt-2026": {"cargoId": "tjmt-analista-ti"},
    "pend-tribunais-tjrj-2026": {"cargoId": "tjrj-analista-ti"},
    "pend-tribunais-tjce-e4": {"cargoId": "tjce-analista-ti"},
    "pend-tribunais-mprj-2026": {
        "cargoId": "mprj-analista-ti",
        "descricao": "Acompanhar o reajuste de 7,5% previsto no orçamento 2026, ainda sem lei em dez/2026.",
    },
    "pend-tribunais-mpsp-gp": {
        "cargoId": "mpsp-atc-eng-computacao",
        "descricao": "Falta fonte oficial do percentual vigente da GP (o Edital 04/2025 implica 117,89%; o Anexo VII da LC 1.410/2024 traz 94,67%) e de eventual revisão 2026; o portal de transparência do MPSP está atrás de verificação Cloudflare. Topo R$ 27.653,62 é cálculo.",
    },
    "pend-tribunais-rs-rga-pccs": {"cargoId": "mprs-analista-mp"},
    "pend-tribunais-tjsc-aq": {"cargoId": "tjsc-analista-sistemas"},
    "pend-controle-tcmgo-tabela": {"cargoId": "tcm-go-auditor-ti"},
    "pend-controle-tceba-tabela": {"cargoId": "tce-ba-auditor"},
    "pend-controle-tcepb-gcex": {"cargoId": "tce-pb-sem-ti"},
    "pend-controle-tcmpa-rga2026": {"cargoId": "tcm-pa-auditor-ti"},
    "pend-controle-tceac-rga2026": {"cargoId": "tce-ac-analista-ti"},
    "pend-controle-tceam-alimentacao": {"cargoId": "tce-am-auditor-ti"},
    "pend-fiscal-fortaleza-2026": {"cargoId": "iss-fortaleza-auditor"},
    "pend-fiscal-recife-2024": {"cargoId": "iss-recife-auditor"},
    "pend-fiscal-salvador-gac": {
        "cargoId": "iss-salvador-auditor",
        "descricao": "Tabela da Gratificação por Avanço de Competência do Grupo Fisco (refs. A–V) de 2025/2026, regras de avanço e da Gratificação de Produtividade Fiscal. As Tabelas Salariais da Transparência não publicam a GAC; o DOM 9.228 tem verificação anti-robô.",
    },
    "pend-fiscal-aracaju-lc139": {
        "cargoId": "iss-aracaju-auditor-ti",
        "descricao": "Ler o texto oficial da LC 139/2014 (progressão entre letras A–P, dedicação exclusiva) e da Lei 3.550/2008 (percentual de mestrado).",
    },
    "pend-fiscal-poa-1454": {"cargoId": "iss-poa-auditor"},
    "pend-fiscal-curitiba-portaria": {"cargoId": "iss-curitiba-auditor"},
    "pend-fiscal-bh-gaaf": {
        "cargoId": "iss-bh-auditor",
        "descricao": "Confirmar o teto de pontos da GAAF e o interstício da progressão por merecimento da Tributação (Lei 7.645/1999 compilada).",
    },
    "pend-fiscal-mg-gepi": {"cargoId": "sefaz-mg-auditor"},
    "pend-fiscal-se-lc450": {"cargoId": "sefaz-se-auditor"},
    "pend-fiscal-am-quota": {"cargoId": "sefaz-am-auditor"},
    "pend-fiscal-ma-ufr": {"cargoId": "sefaz-ma-auditor"},
    "pend-fiscal-rr-tabela": {"cargoId": "sefaz-rr-auditor"},
    "pend-fiscal-ba-cet": {"cargoId": "sefaz-ba-auditor"},
    "pend-bnb-especialista-ti-topo": {
        "cargoId": "bnb-especialista-ti",
        "descricao": "Tabela do PCR do Especialista Técnico (18 níveis) não publicada; valores oficiais só da nota de 06/12/2023 (R$ 6.556,92 / R$ 10.099,82). Obter tabela vigente (set/2026), regras de promoção e benefícios via LAI ou edital de TI futuro.",
    },
    "pend-banestes-analista-ti-topo": {"cargoId": "banestes-analista-ti"},
    "pend-banrisul-tecnico-ti-topo": {"cargoId": "banrisul-tecnico-ti-ns"},
    "pend-basa-ti-topo": {"cargoId": "basa-tecnico-cientifico-ti"},
    "pend-bb-agente-ti-topo": {"cargoId": "bb-agente-ti"},
    "pend-caixa-tbn-ti-topo": {"cargoId": "caixa-tbn-ti"},
    "pend-fiscal-cuiaba-cota": {"cargoId": "iss-cuiaba-auditor-ti"},
    "pend-fiscal-ce-coluna-affe": {"cargoId": "sefaz-ce-auditor"},
}

# Destino de cada string de cargos[].pendencias (id de pendência existente ou nova).
MAPA_PENDENCIAS = {
    "senado-analista-ti": {"Edital novo previsto para 2027": "pend-legislativa-senado-edital-2027"},
    "camara-analista-ti": {
        "Ato da Mesa para GDAE > 40% e cursos/certificações do AE": "pend-legislativa-camara",
        "Tabela Pró-Saúde 2026": "pend-legislativa-camara",
        "Confirmar 3 cargos vagos de TI em fonte oficial": "pend-legislativa-camara",
    },
    "tcu-auditor-ti": {
        "Ato do TCU fixando GDAE acima de 40%": "pend-controle-tcu-gdae-aeq",
        "Confirmar se pagamento do AEQ já ocorre": "pend-controle-tcu-gdae-aeq",
    },
    "tce-pe-auditor-ti": {"Confirmar tabela out/2026 e auxílio-alimentação em fonte primária": "pend-controle-tcepe-auditor-tabela"},
    "tce-pe-analista-ti": {"Confirmar tabela out/2026 e auxílio-alimentação em fonte primária": "pend-controle-tcepe-analista-tabela"},
    "tce-pr-auditor-ti": {
        "Confirmar número da lei de 2026 (PL 644/2026, +4,39% desde 01/05/2026) e tabela 2026 oficial": "pend-controle-tce-pr-2026",
        "Tabela de Temporalidade (Anexo III Lei 18.691/2015) não lida": "pend-controle-tce-pr-2026",
    },
    "tcm-rj-auditor-ti": {
        "Percentual do AQ": "pend-controle-tcmrj-aq",
        "Valor do ponto da GDI (ciclo regulamentado pela Res. TCMRio 143/2026)": "pend-controle-tcmrj-gdi",
    },
    "tcdf-auditor-ti": {"Pré-escolar em fonte primária": "pend-controle-tcdf-pre-escolar"},
    "tce-pi-auditor-ti": {"Confirmar valor atual do AQ de mestrado (R$ 800 + 25% Lei 7.710/2021 = R$ 1.000, cálculo)": "pend-controle-tcepi-aq"},
    "tcm-sp-auditor-ti": {
        "Anexo II da Lei 13.877/2004 (tempo e títulos por nível) não lido": "pend-controle-tcmsp-anexo-ii",
        "Auxílios alimentação/refeição só em notícia": "pend-controle-tcmsp-auxilios",
    },
    "tce-rn-auditor-ti": {"Valor do auxílio-saúde (Res. 27/2023)": "pend-controle-tcern-saude"},
    "tce-ms-auditor-ti": {
        "Tabela oficial TCE-MS 2026 (valores calculados)": "pend-controle-tce-ms-2026",
        "Percentual por título da Gratificação de Especialização": "pend-controle-tce-ms-2026",
        "Auxílios só em notícia": "pend-controle-tce-ms-2026",
    },
    "tcm-ba-analista-sistema": {"Auxílios do TCM-BA": "pend-controle-tcmba-auxilios"},
    "tce-am-auditor-ti": {"Valor do auxílio-alimentação 2026 (Lei 8.534/2026, art. 3º) em fonte primária": "pend-controle-tceam-alimentacao"},
    "tce-to-auditor": {"Auxílio-alimentação R$ 2.440,30 (Ato 104/2026) só em notícia": "pend-controle-tceto-alimentacao"},
    "tce-sc-auditor-ti": {"Confirmar valor exato de 20% do último nível na tabela oficial": "pend-controle-tcesc-topo"},
    "tce-ba-auditor": {"Confirmar tabela 2026 publicada pelo TCE-BA (portal mostra base 2023)": "pend-controle-tceba-tabela"},
    "tce-rj-auditor-ti": {
        "Interstício entre índices/categorias (Lei 4.787/2006, arts. 6º ss.) não lido": "pend-controle-tcerj-intersticio",
        "Percentual de mestrado do AQF (Res. 251/2006)": "pend-controle-tcerj-aqf",
    },
    "tce-ce-analista-ti": {"Conferir no DOE o valor atualizado da GDP (2019: R$ 1.051 / R$ 3.153)": "pend-controle-tcece-gdp"},
    "tce-al-agente-ti": {"Confirmar se a Classe D por mestrado pode ser concedida já no estágio probatório": "pend-controle-tceal-classe-d"},
    "tce-ap-analista-ti": {"Valores dos auxílios alimentação e saúde (art. 56)": "pend-controle-tceap-auxilios"},
    "tcm-pa-auditor-ti": {"Confirmar ato do TCM-PA aplicando os 6% de 2026 (art. 59 da Lei 9.493)": "pend-controle-tcmpa-rga2026"},
    "tce-ac-analista-ti": {"Confirmar se a RGA de 5,08% (jun/2026) foi aplicada aos servidores do TCE-AC": "pend-controle-tceac-rga2026"},
    "tce-se-auditor-ti": {"Auxílios alimentação (R$ 2.031,56) e saúde só em notícia": "pend-controle-tcese-auxilios"},
    "tce-pb-sem-ti": {"Confirmar o valor da GCEX 2026 (R$ 10.150,47) em ato oficial (calculado de 8.759,08)": "pend-controle-tcepb-gcex"},
    "tce-mt-auditor": {"Confirmar especialidade de TI": "pend-controle-tcemt-especialidade"},
    "tcm-go-auditor-ti": {"Confirmar valores da Classe D e do A1 em tabela oficial (nenhum servidor D/A na amostra da folha)": "pend-controle-tcmgo-tabela"},
    "mpu-analista-ti": {"Auxílio-alimentação 2026 em fonte oficial": "pend-tribunais-mpu-alimentacao"},
    "bc-auditor-ti": {"Confirmar se o edital autorizado (Portaria MGI 5.508/2026, prazo até 03/01/2027) abrirá área de TI": "pend-financeira-bc"},
    "cvm-inspetor-ti": {
        "Posicionamento de ingresso no Anexo XIII": "pend-financeira-cvm-ingresso",
        "Confirmar auxílios específicos": "pend-financeira-cvm-auxilios",
    },
    "susep-analista-ti": {"Confirmar auxílios específicos": "pend-financeira-susep-auxilios"},
    "bndes-analista-ti": {"Ler o PDF do NPCS data-base set/2026 (bndes.gov.br) para o valor após reajustes 2025/2026 e verificar prorrogação em jan/2027": "pend-financeira-bndes-npcs"},
    "finep-analista-ti": {"Confirmar se houve reajuste de set/2026 e se a gratificação de mestrado (1.553,39 no edital) foi reajustada nos ACTs 2024/2025": "pend-financeira-finep-tabela"},
    "petrobras-analista-ti": {
        "RMNR reajustada em set/2026": "pend-financeira-petrobras-tabela",
        "PLR e eventual adicional de título": "pend-financeira-petrobras-tabela",
    },
    "dataprev-analista-ti": {"Título no ACT e homologação": "pend-financeira-dataprev-titulo"},
    "serpro-analista-ti": {"Confirmar valor facial do tíquete-alimentação (24/mês + 24 em dez)": "pend-financeira-serpro-ticket"},
    "bnb-especialista-ti": {"Benefícios do BNB": "pend-bnb-especialista-ti-topo"},
    "agencias-especialista": {
        "Nome das 4 especialidades no edital da ANPD (prazo 24/12/2026)": "pend-agencias-anpd",
        "Pedidos de 2027 (ANTT citou TI no Voto DG 22/2026)": "pend-agencias-pedidos-2027",
    },
    "agencias-analista-adm": {"Fonte primária dos pedidos de 2027 de Anatel e Anac": "pend-agencias-analista-pedidos"},
    "sefaz-ce-auditor": {"Confirmar qual coluna do Anexo IV do Decreto 37.318/2026 se aplica ao AFFE (R$ 16.251,18) frente ao valor do Edital 01/2026 (R$ 16.136,64)": "pend-fiscal-ce-coluna-affe"},
    "sefaz-mt-auditor": {"Acompanhar retomada do Edital 001/2025 SEFAZ-MT (suspenso em 2026)": "pend-fiscal-mt-retomada"},
    "sefaz-ms-auditor": {"Conferir a tabela 2026 do Grupo TAF no Portal da Transparência MS ou no DOE-MS": "pend-fiscal-ms-tabela-2026"},
    "sefaz-pi-auditor": {"Confirmar tabela publicada pós-Lei 8.941/2026 (+5,6%) e valor do decreto da indenização de transporte": "pend-fiscal-pi-tabela"},
    "sefaz-go-auditor": {"Confirmar tabela atualizada de A-1 no diário oficial de GO": "pend-fiscal-go-tabela"},
    "sefaz-am-auditor": {"Valor da quota de nov/dez 2026 (portaria mensal GSEFAZ não localizada)": "pend-fiscal-am-quota"},
    "sefaz-ap-auditor": {"Ler Anexo III oficial da Lei 3.100/2024 com valores nominais e o interstício de promoção entre classes (Lei 982/2006 art. 18 §2º)": "pend-fiscal-ap-anexo-iii"},
    "sefaz-to-auditor": {"Confirmar se a promoção pode ocorrer a partir de qualquer padrão (art. 24–27 Lei 1.609/2005) e o abate-teto no topo": "pend-fiscal-to-promocao"},
    "sefaz-al-auditor": {"Regulamentação da indenização de transporte/alimentação": "pend-fiscal-al-indenizacoes"},
    "sefaz-rn-auditor": {"Confirmar valor unitário da UPV 2026 (R$ 294,64) no ato oficial": "pend-fiscal-rn-upv-2026"},
    "sefaz-df-auditor": {"Verificar se houve lei distrital de reajuste com efeitos em 2027 para a Auditoria Tributária": "pend-fiscal-df-reajuste-2027"},
    "sefaz-es-auditor": {"Ler tabela SEGER/ES com os 60 valores de referência pós-Lei 12.788/2026": "pend-fiscal-es-tabela"},
    "sefaz-ac-auditor": {"Confirmar tabela oficial AC pós-jun/2026 (Portal Transparência AC) e percentual da indenização por atividades especiais": "pend-fiscal-ac-ias"},
    "sefaz-pe-auditor": {"Confirmar o percentual vigente da Gratificação de Risco de Vida e o valor da GRG em 2026": "pend-fiscal-pe-gratificacoes"},
    "sefaz-ma-auditor": {
        "Valor da UFR-MA 2026 (SEFAZ-MA) para calcular a quota da Gratificação de Aumento de Produtividade": "pend-fiscal-ma-ufr",
        "Reler o art. 20 da Lei 9.664/2012 (interstício da progressão por tempo)": "pend-fiscal-ma-ufr",
    },
    "sefaz-pr-auditor": {"Confirmar AF-A de ago/2026 e valor das quotas de produtividade no diário oficial do PR": "pend-fiscal-pr-af-a"},
    "sefaz-se-auditor": {
        "Ler o texto da LC 450/2026 (data de efeito e tabela publicada)": "pend-fiscal-se-lc450",
        "Valor da gratificação REV": "pend-fiscal-se-lc450",
    },
    "sefaz-pa-auditor": {"Ler o número de quotas e o valor da UPF-PA 2026 para estimar a produtividade": "pend-fiscal-pa-produtividade"},
    "sefaz-rs-auditor": {"Confirmar o VB isolado da Classe A em lei ou tabela oficial (a relação do Tesouro só traz VB + PPE)": "pend-fiscal-rs-vb-ppe"},
    "sefaz-mg-auditor": {"Sanção do PL 5.234/2026 (novo valor do ponto da GEPI)": "pend-fiscal-mg-gepi"},
    "sefaz-rr-auditor": {"Ler as leis da RGA 2025 (5%) e 2026 (6,5%) no DOE-RR e o valor atual em reais do ponto da GEP": "pend-fiscal-rr-tabela"},
    "sefaz-ba-auditor": {"Percentual e base da CET (Lei 6.932/1996) para o Auditor Fiscal": "pend-fiscal-ba-cet"},
    "tjpr-analista-sistemas": {
        "Ler o Anexo IIIa 2026 no BI do TJPR (publico.bi.tjpr.jus.br) para confirmar os centavos": "pend-tribunais-tjpr-2026",
        "Ler valor atualizado da GIQF-T (Dec. Judiciário 583/2025)": "pend-tribunais-tjpr-2026",
        "Confirmar novo valor do auxílio-alimentação após o Decreto Judiciário 316/2026": "pend-tribunais-tjpr-2026",
    },
    "tjrj-analista-ti": {"Confirmar se houve revisão 2026 no TJRJ após a saída do RRF (06/05/2026)": "pend-tribunais-tjrj-2026"},
    "tjrs-analista-ti": {"Conferir Anexo VI da Lei 16.390/2025 no DOE/ALRS (lido em compilação)": "pend-tribunais-tjrs-anexo-vi"},
    "tjmt-analista-ti": {
        "Ler a tabela de subsídio 2026 do TJMT (pós-RGA 5,4%) para confirmar os centavos": "pend-tribunais-tjmt-2026",
        "Confirmar a classe de enquadramento com mestrado para Analista de TI": "pend-tribunais-tjmt-2026",
    },
    "mprj-analista-ti": {"Acompanhar reajuste de 7,5% previsto no orçamento 2026 (sem lei até dez/2026)": "pend-tribunais-mprj-2026"},
    "mprs-analista-mp": {"Acompanhar PL do novo PCCS do MPRS (18 classes, até R$ 21.497,71) e RGA RS 2027": "pend-tribunais-rs-rga-pccs"},
    "iss-sp-auditor-ti": {"Ler decomposição fixa/variável da tabela QPAT maio/2026 (Lei 18.463/2026) e valores de auxílios": "pend-fiscal-iss-sp-qpat"},
    "iss-bh-auditor": {"Confirmar o teto de pontos da GAAF e o intervalo exato da progressão por merecimento da Tributação (Lei 7.645/1999 compilada)": "pend-fiscal-bh-gaaf"},
    "iss-aracaju-auditor-ti": {"Ler o texto oficial da LC 139/2014 (progressão, dedicação exclusiva) e da Lei 3.550/2008 (percentual de mestrado)": "pend-fiscal-aracaju-lc139"},
    "tjsc-analista-sistemas": {"Confirmar requisitos de concessão da GATIC (35%) e da Assistência Médico-Social no TJSC": "pend-tribunais-tjsc-gatic"},
    "iss-fortaleza-auditor": {"Localizar o decreto com as tabelas de 2026 (LC 458/2026) e o valor do ponto da RAV (Decreto 16.578/2026)": "pend-fiscal-fortaleza-2026"},
    "iss-curitiba-auditor": {"Confirmar a Portaria SMGP 1112/2026 em domínio oficial de Curitiba e a regulamentação da produtividade interfederativa (art. 25, V)": "pend-fiscal-curitiba-portaria"},
    "mpsp-atc-eng-computacao": {"Confirmar percentual vigente da GP e eventual revisão 2026 (portal MPSP atrás de Cloudflare)": "pend-tribunais-mpsp-gp"},
    "tjce-analista-ti": {"Ler a tabela consolidada 2026 do TJCE para confirmar E4": "pend-tribunais-tjce-e4"},
    "iss-recife-auditor": {"Ler a Lei 19.210/2024 (possível reajuste do ATM em 2024) e consolidar a tabela ATM de 2025/2026": "pend-fiscal-recife-2024"},
    "iss-poa-auditor": {"Confirmar a tabela do padrão AF após a Lei 14.706/2026 e se o art. 24 da LC 875/2020 alcança o AF": "pend-fiscal-poa-1454"},
    "iss-salvador-auditor": {"Localizar a tabela da GAC do Grupo Fisco 2025/2026 e a regra da Gratificação de Produtividade Fiscal": "pend-fiscal-salvador-gac"},
    "iss-cuiaba-auditor-ti": {"Valor da cota de Produtividade Fiscal e de Esforço Coletivo em 2026": "pend-fiscal-cuiaba-cota"},
}


def data_chave(c: dict) -> str:
    return max((c.get(k) or "") for k in ("inscricaoFim", "dataProva", "validadeAte"))


def situacao_derivada(concursos: list[dict]) -> str:
    if not concursos:
        return "sem_previsao"
    ativos = sorted((c for c in concursos if c["situacao"] in ATIVAS), key=data_chave, reverse=True)
    if ativos:
        return min(ativos, key=lambda c: ATIVAS.index(c["situacao"]))["situacao"]
    return max(concursos, key=data_chave)["situacao"]


def main() -> None:
    cargos = ler("cargos")
    concursos = ler("concursos")
    pendencias = ler("pendencias")
    perfil = ler("perfil")

    if not any("situacaoConcurso" in c or "pendencias" in c for c in cargos) and all("cargoId" in c for c in concursos):
        print("Dados já no contrato novo; nada a migrar.")
        return

    cargo_por_id = {c["id"]: c for c in cargos}
    situacao_antiga = {c["id"]: c["situacaoConcurso"] for c in cargos}

    # 1. cargoIds (lista) -> cargoId; RFB vira um concurso por cargo.
    novos: list[dict] = []
    for conc in concursos:
        if "cargoIds" in conc:
            ids = conc.pop("cargoIds")
            conc["cargoId"] = ids[0]
            if conc["id"] == "conc-rfb-2026":
                analista = dict(conc)
                analista.update(CONCURSO_RFB_ANALISTA)
                novos.append((conc, analista))
                continue
            if len(ids) != 1:
                sys.exit(f"{conc['id']} tem mais de um cargo: {ids}")
        novos.append((conc, None))
    concursos = []
    for conc, extra in novos:
        concursos.append(conc)
        if extra:
            concursos.append(extra)

    for id_, campos in AJUSTES_CONCURSO.items():
        alvo = next(c for c in concursos if c["id"] == id_)
        alvo.update(campos)

    # 2. Concursos para cargos com situação ativa/homologada sem registro.
    com_concurso = {c["cargoId"] for c in concursos}
    criados = {c["cargoId"]: c for c in NOVOS_CONCURSOS}
    faltando = {cid for cid, s in situacao_antiga.items() if s != "sem_previsao" and cid not in com_concurso}
    if faltando != set(criados):
        sys.exit(f"Concursos a criar não batem.\n  faltam: {sorted(faltando - set(criados))}\n  sobram: {sorted(set(criados) - faltando)}")
    for novo in NOVOS_CONCURSOS:
        cargo = cargo_por_id[novo["cargoId"]]
        if novo["situacao"] != cargo["situacaoConcurso"]:
            sys.exit(f"{novo['id']}: situação {novo['situacao']} ≠ cargo {cargo['situacaoConcurso']}")
        novo["carreira"] = cargo["carreira"]
        novo["fonteGrau"] = cargo["fonte"]["grau"]
        concursos.append(novo)
    concursos = [ordenar(c, ORDEM_CONCURSO) for c in concursos]

    # 3. Pendências.
    existentes = {p["id"] for p in pendencias}
    novas_ids = {p["id"] for p in NOVAS_PENDENCIAS}
    destinos_validos = (existentes - REMOVER_PENDENCIAS) | novas_ids
    for cargo in cargos:
        mapa = MAPA_PENDENCIAS.get(cargo["id"], {})
        if set(mapa) != set(cargo["pendencias"]):
            sys.exit(f"Pendências de {cargo['id']} sem destino: {sorted(set(cargo['pendencias']) - set(mapa))}"
                     f" / mapeadas a mais: {sorted(set(mapa) - set(cargo['pendencias']))}")
        for destino in mapa.values():
            if destino not in destinos_validos:
                sys.exit(f"Destino inexistente {destino} ({cargo['id']})")
    faltam_ajuste = set(AJUSTES_PENDENCIA) - existentes
    if faltam_ajuste:
        sys.exit(f"Ajustes para pendências inexistentes: {sorted(faltam_ajuste)}")

    saida = []
    for p in pendencias:
        if p["id"] in REMOVER_PENDENCIAS:
            continue
        p.update(AJUSTES_PENDENCIA.get(p["id"], {}))
        saida.append(ordenar(p, ORDEM_PENDENCIA))
    saida.extend(ordenar(p, ORDEM_PENDENCIA) for p in NOVAS_PENDENCIAS)
    for p in saida:
        if "cargoId" in p and p["cargoId"] not in cargo_por_id:
            sys.exit(f"{p['id']}: cargoId {p['cargoId']} inexistente")
        if "cargoId" in p and cargo_por_id[p["cargoId"]]["carreira"] != p["carreira"]:
            sys.exit(f"{p['id']}: carreira {p['carreira']} ≠ cargo {p['cargoId']}")

    # 4. Cargos sem situacaoConcurso/pendencias e com notas da carreira.
    for cargo in cargos:
        if cargo["id"] in NOTAS_CARGO:
            cargo["notas"] = NOTAS_CARGO[cargo["id"]]
        del cargo["situacaoConcurso"]
        del cargo["pendencias"]

    # 5. Relatório da situação derivada.
    por_cargo: dict[str, list[dict]] = {}
    for c in concursos:
        por_cargo.setdefault(c["cargoId"], []).append(c)
    mudou = []
    for cid, antiga in situacao_antiga.items():
        nova = situacao_derivada(por_cargo.get(cid, []))
        if nova != antiga:
            mudou.append(f"  {cid}: {antiga} -> {nova}")

    perfil["atualizadoEm"] = HOJE
    gravar("concursos", concursos)
    gravar("pendencias", saida)
    gravar("cargos", cargos)
    gravar("perfil", perfil)

    print(f"Concursos: {len(concursos)} ({len(NOVOS_CONCURSOS) + 1} novos)")
    print(f"Pendências: {len(pendencias)} -> {len(saida)} ({len(NOVAS_PENDENCIAS)} novas, {len(REMOVER_PENDENCIAS)} removidas)")
    print("Situação derivada diferente da antiga:" if mudou else "Situação derivada igual à antiga em todos os cargos.")
    for linha in mudou:
        print(linha)


if __name__ == "__main__":
    main()
