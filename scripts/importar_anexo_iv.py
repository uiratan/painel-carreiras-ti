#!/usr/bin/env python3
"""Importa a série do Anexo IV-a (Res. CNJ 102/2009) consolidada pelo CSJT.

Lê a página de anexos do CSJT, baixa cada planilha do Anexo IV-a (cargos
efetivos), extrai por TRT os totais da carreira de Analista Judiciário e grava
em data/trts.json, no campo `analistasAnexoIV` de cada tribunal.

Uso:
    python3 -m venv .venv && .venv/bin/pip install -r scripts/requirements.txt
    .venv/bin/python scripts/importar_anexo_iv.py
"""

from __future__ import annotations

import io
import json
import re
import sys
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

import openpyxl

PAGINA = "https://www.csjt.jus.br/web/csjt/anexos-da-resolucao-cnj-102-2009-e-portaria-conjunta-mpog-5-2015"
BASE = "https://www.csjt.jus.br"
RAIZ = Path(__file__).resolve().parent.parent
DESTINO = RAIZ / "data" / "trts.json"
CACHE = RAIZ / "scripts" / ".cache-anexo-iv"
UA = {"User-Agent": "Mozilla/5.0 (levantamento concursos)"}

MESES = {
    "jan": 1, "fev": 2, "mar": 3, "abr": 4, "abril": 4, "mai": 5, "jun": 6,
    "jul": 7, "ago": 8, "agosto": 8, "set": 9, "out": 10, "nov": 11, "dez": 12, "dezembro": 12,
}


def baixar(url: str) -> bytes:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def referencia(nome: str) -> str | None:
    """Extrai AAAA-MM do nome do arquivo (vários padrões usados pelo CSJT)."""
    n = urllib.parse.unquote(nome).lower().replace("+", " ")
    m = re.search(r"(20\d\d)[_ ]?(0[1-9]|1[0-2])(?!\d)", n)
    if m:
        return f"{m.group(1)}-{m.group(2)}"
    m = re.search(r"(jan|fev|mar|abril|abr|mai|jun|jul|agosto|ago|set|out|nov|dezembro|dez)[-_ ]+(20\d\d)", n)
    if m:
        return f"{m.group(2)}-{MESES[m.group(1)]:02d}"
    return None


def listar_anexos_iva() -> dict[str, str]:
    html = baixar(PAGINA).decode("utf-8", "ignore")
    links = set(re.findall(r'href="((?:https://www\.csjt\.jus\.br)?/documents/[^"]+)"', html))
    escolhidos: dict[str, tuple[int, str]] = {}
    for link in links:
        url = link if link.startswith("http") else BASE + link
        nome = urllib.parse.unquote(url.split("?")[0]).lower().replace("+", " ")
        if not re.search(r"(anexo ?iv-a|anexoiv-a|anexo-iv-a|anexo 4-a)", nome):
            continue
        if nome.endswith(".pdf"):
            continue
        ref = referencia(nome)
        if not ref:
            continue
        # Prioriza versões retificadas/completas quando houver mais de uma no período.
        prioridade = 2 if re.search(r"retific|_ret|complet", nome) else 1
        if ref not in escolhidos or prioridade > escolhidos[ref][0]:
            escolhidos[ref] = (prioridade, url)
    return {ref: url for ref, (_, url) in sorted(escolhidos.items())}


def numeros(linha) -> list[float]:
    return [c for c in linha if isinstance(c, (int, float)) and not isinstance(c, bool)]


def extrair_trt(ws) -> dict | None:
    linhas = [list(r) for r in ws.iter_rows(values_only=True)]
    idx_total = None
    for i, r in enumerate(linhas):
        textos = [str(c).strip().upper() for c in r if isinstance(c, str)]
        if any(t.startswith("TOTAL ANALISTA") for t in textos):
            idx_total = i
            break
    if idx_total is None:
        return None
    tot = numeros(linhas[idx_total])
    padrao13 = None
    for r in linhas[:idx_total]:
        nums = numeros(r)
        if nums and nums[0] == 13 and len(nums) >= 6:
            padrao13 = nums[1:]
            break
    if len(tot) < 5:
        return None
    estaveis, nao_estaveis, ocupados, vagos, total = tot[:5]
    aposentados = tot[5] if len(tot) > 5 else None
    consistente = abs(estaveis + nao_estaveis - ocupados) < 0.5 and abs(ocupados + vagos - total) < 0.5
    return {
        "ocupados": int(ocupados),
        "naoEstaveis": int(nao_estaveis),
        "vagos": int(vagos),
        "total": int(total),
        "padrao13": int(padrao13[2]) if padrao13 and len(padrao13) > 2 else None,
        "aposentados": int(aposentados) if aposentados is not None else None,
        "consistente": consistente,
    }


def processar(ref: str, url: str) -> dict[int, dict]:
    CACHE.mkdir(parents=True, exist_ok=True)
    arq = CACHE / f"{ref}.xlsx"
    if not arq.exists():
        arq.write_bytes(baixar(url))
    try:
        wb = openpyxl.load_workbook(io.BytesIO(arq.read_bytes()), read_only=True, data_only=True)
    except Exception as e:  # noqa: BLE001
        print(f"  {ref}: não abriu ({e})", file=sys.stderr)
        return {}
    out: dict[int, dict] = {}
    for nome in wb.sheetnames:
        m = re.fullmatch(r"\s*TRT\s*-?\s*(\d{1,2})\s*", nome, flags=re.I)
        if not m:
            continue
        dados = extrair_trt(wb[nome])
        if dados:
            out[int(m.group(1))] = dados
    return out


def main() -> None:
    anexos = listar_anexos_iva()
    print(f"{len(anexos)} períodos do Anexo IV-a encontrados")
    serie: dict[int, list[dict]] = {}
    fontes: dict[int, str] = {}
    for ref, url in anexos.items():
        dados = processar(ref, url)
        print(f"  {ref}: {len(dados)} TRTs")
        for n, d in dados.items():
            serie.setdefault(n, []).append({"ref": ref, **d})
            fontes[n] = url

    base = json.loads(DESTINO.read_text(encoding="utf-8")) if DESTINO.exists() else {"tribunais": []}
    por_id = {t["id"]: t for t in base.get("tribunais", [])}
    for n in range(1, 25):
        tid = f"trt-{n}"
        trib = por_id.setdefault(tid, {"id": tid, "nome": f"TRT da {n}ª Região"})
        pontos = sorted(serie.get(n, []), key=lambda p: p["ref"])
        trib["analistasAnexoIV"] = {
            "serie": pontos,
            "fonte": {
                "url": fontes.get(n, PAGINA),
                "pagina": PAGINA,
                "selo": "csjt_cnj",
                "descricao": "CSJT – Anexo IV-a da Res. CNJ 102/2009 (consolidado da Justiça do Trabalho, aba do TRT), totais da carreira de Analista Judiciário, todas as áreas e especialidades",
                "consultadoEm": date.today().isoformat(),
            },
        }
    base["tribunais"] = [por_id[f"trt-{n}"] for n in range(1, 25)]
    base["atualizadoEm"] = date.today().isoformat()
    DESTINO.write_text(json.dumps(base, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"gravado em {DESTINO.relative_to(RAIZ)}")


if __name__ == "__main__":
    main()
