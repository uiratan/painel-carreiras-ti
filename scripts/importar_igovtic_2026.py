#!/usr/bin/env python3
"""Importa da base do iGovTIC-JUD 2026 (CNJ) os itens de pessoal de TIC por TRT.

Lê o CSV "até o nível de pergunta" publicado pelo CNJ e grava em data/trts.json,
no campo `ticIgov2026` de cada tribunal, as respostas e notas dos itens:
  17.1 quadro permanente de TIC compatível com o referencial mínimo;
  17.2 reconhecimento, valorização e retenção dos servidores de TIC;
  17.3 análise de rotatividade dos servidores de TIC.
A base de 2026 não traz quantitativos de cargos.

Uso:
    python3 scripts/importar_igovtic_2026.py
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
CSV_URL = "https://www.cnj.jus.br/wp-content/uploads/2026/09/resultados-igovtic-jud-2026.csv"
RAIZ = Path(__file__).resolve().parent.parent
DESTINO = RAIZ / "data" / "trts.json"
CACHE = RAIZ / "scripts" / ".cache-igovtic"
UA = {"User-Agent": "Mozilla/5.0 (levantamento concursos)"}
ITENS = ("17.1", "17.2", "17.3")


def baixar(url: str) -> bytes:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def ler_csv() -> list[list[str]]:
    CACHE.mkdir(parents=True, exist_ok=True)
    arq = CACHE / "resultados-igovtic-jud-2026.csv"
    if not arq.exists():
        arq.write_bytes(baixar(CSV_URL))
    raw = arq.read_bytes()
    try:
        texto = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        texto = raw.decode("latin-1")
    return list(csv.reader(io.StringIO(texto), delimiter=";"))


def nota(v: str) -> float | None:
    v = (v or "").strip().replace(",", ".")
    if v == "":
        # Célula vazia é item sem pontuação (resposta "Não", reprovada ou ausente).
        return 0.0
    try:
        return float(v)
    except ValueError:
        return None


def resposta(v: str) -> str | None:
    v = (v or "").strip()
    # "0" na coluna de resposta indica item sem resposta válida (nota zero).
    return None if v in ("", "0") else v


def main() -> None:
    linhas = ler_csv()
    cab = linhas[0]
    col: dict[str, tuple[int, int | None]] = {}
    for item in ITENS:
        i = next(k for k, c in enumerate(cab) if c.startswith("Pergunta") and f"Item {item}:" in c)
        j = next((k for k, c in enumerate(cab) if c.strip() == f"Nota Item {item}"), None)
        col[item] = (i, j)
    j17 = next(k for k, c in enumerate(cab) if c.startswith("Nota Pergunta 17"))

    dados: dict[int, dict] = {}
    for row in linhas[1:]:
        m = re.fullmatch(r"\s*TRT\s*-?\s*(\d{1,2})\s*", row[0])
        if not m:
            continue
        reg: dict = {}
        for item, (i, j) in col.items():
            chave = item.replace(".", "")
            reg[f"item{chave}"] = resposta(row[i])
            # A base não publica a nota isolada do item 17.3.
            reg[f"nota{chave}"] = nota(row[j]) if j is not None else None
        reg["notaPergunta17"] = nota(row[j17])
        dados[int(m.group(1))] = reg

    base = json.loads(DESTINO.read_text(encoding="utf-8"))
    por_id = {t["id"]: t for t in base["tribunais"]}
    hoje = date.today().isoformat()
    for n in range(1, 25):
        trib = por_id[f"trt-{n}"]
        reg = dados.get(n)
        if reg is None:
            continue
        trib["ticIgov2026"] = {
            **reg,
            "fonte": {
                "url": CSV_URL,
                "pagina": PAGINA,
                "selo": "csjt_cnj",
                "descricao": "CNJ – iGovTIC-JUD 2026, base até o nível de pergunta (autodeclarado e validado pelo CNJ)",
                "consultadoEm": hoje,
            },
        }
    DESTINO.write_text(json.dumps(base, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(dados)} TRTs gravados em {DESTINO.relative_to(RAIZ)}")


if __name__ == "__main__":
    main()
