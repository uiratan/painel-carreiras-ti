#!/usr/bin/env python3
"""Importa da base do iGovTIC-JUD 2024 (CNJ) os quantitativos de pessoal de TIC por TRT.

O ciclo de 2024 é o último que publica, por órgão, as perguntas 9 a 15 da seção 1:
   9 cargos de TIC do quadro permanente (sem comissionados);
  10 cargos necessários de TIC segundo o Guia da ENTIC-JUD (Res. CNJ 370/2021);
  11 cargos de TIC ocupados por servidores de TIC (com comissionados);
  12 cargos de TIC vagos do quadro permanente;
  13 total de usuários internos (TUInt);
  15 total de usuários de recursos de TIC (TURTIC).
Grava em data/trts.json, no campo `ticIgov2024` de cada tribunal.

Uso:
    python3 scripts/importar_igovtic_2024.py
"""

from __future__ import annotations

import csv
import io
import json
import re
import urllib.request
from datetime import date
from pathlib import Path

PAGINA = (
    "https://www.cnj.jus.br/tecnologia-da-informacao-e-comunicacao/"
    "comite-nacional-de-gestao-de-tecnologia-da-informacao-e-comunicacao-do-poder-judiciario/"
    "resultado-do-questionario-de-tic/"
)
CSV_URL = "https://www.cnj.jus.br/wp-content/uploads/2024/11/igovtic-jud-2024-resultado-geral-2024-11-11-revisao-portal.csv"
RAIZ = Path(__file__).resolve().parent.parent
DESTINO = RAIZ / "data" / "trts.json"
CACHE = RAIZ / "scripts" / ".cache-igovtic"
UA = {"User-Agent": "Mozilla/5.0 (levantamento concursos)"}
PERGUNTAS = {
    "quadroTIC": 9,
    "necessarios": 10,
    "ocupados": 11,
    "vagos": 12,
    "usuariosInternos": 13,
    "turtic": 15,
}
# Respostas que contradizem as demais do próprio órgão; o valor é mantido como publicado.
OBSERVACOES = {
    12: "O TRT-12 declarou 91 cargos vagos com quadro de 64 e 77 ocupados; o número de vagos é incompatível com os demais e não foi usado.",
}
IGNORAR = {12: ("vagos",)}


def baixar(url: str) -> bytes:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def ler_csv() -> list[list[str]]:
    CACHE.mkdir(parents=True, exist_ok=True)
    arq = CACHE / Path(CSV_URL).name
    if not arq.exists():
        arq.write_bytes(baixar(CSV_URL))
    raw = arq.read_bytes()
    try:
        texto = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        texto = raw.decode("latin-1")
    return list(csv.reader(io.StringIO(texto), delimiter=";"))


def inteiro(v: str) -> int | None:
    v = (v or "").strip().replace(".", "")
    return int(v) if v.isdigit() else None


def main() -> None:
    linhas = ler_csv()
    cab = linhas[0]
    col = {
        chave: next(i for i, c in enumerate(cab) if c.strip().startswith(f"Pergunta {n}:"))
        for chave, n in PERGUNTAS.items()
    }

    dados: dict[int, dict] = {}
    for row in linhas[1:]:
        m = re.fullmatch(r"\s*TRT\s*-?\s*(\d{1,2})\s*", row[0])
        if not m:
            continue
        n = int(m.group(1))
        reg = {chave: inteiro(row[i]) for chave, i in col.items()}
        for chave in IGNORAR.get(n, ()):
            reg[chave] = None
        reg["observacao"] = OBSERVACOES.get(n)
        dados[n] = reg

    base = json.loads(DESTINO.read_text(encoding="utf-8"))
    por_id = {t["id"]: t for t in base["tribunais"]}
    hoje = date.today().isoformat()
    for n in range(1, 25):
        reg = dados.get(n)
        if reg is None:
            continue
        por_id[f"trt-{n}"]["ticIgov2024"] = {
            **reg,
            "periodo": "ciclo 2024 do iGovTIC-JUD (evidências de setembro de 2023 a maio de 2024)",
            "fonte": {
                "url": CSV_URL,
                "pagina": PAGINA,
                "selo": "csjt_cnj",
                "descricao": "CNJ – iGovTIC-JUD 2024, resultado geral, perguntas 9 a 15 (autodeclarado pelo tribunal)",
                "consultadoEm": hoje,
            },
        }
    DESTINO.write_text(json.dumps(base, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(dados)} TRTs gravados em {DESTINO.relative_to(RAIZ)}")


if __name__ == "__main__":
    main()
