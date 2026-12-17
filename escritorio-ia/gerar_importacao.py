"""Gera o arquivo .zip que o OpenBot importa (Server settings -> Import -> Hermes Agent).

Uso:  python escritorio-ia/gerar_importacao.py
Saída: Downloads/openbot-escritorio-ibiapaba-AAAA-MM-DD.zip

Segue o formato "openbot-agent-import" versão 1 descrito pelo próprio OpenBot.
"""
import datetime as dt
import json
import os
import re
import shutil
import sys
import tempfile
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
from agentes import AGENTES, FUSO  # noqa: E402

HABILIDADES = AQUI / "habilidades"
PROIBIDOS = re.compile(r"(^\.env|private.*key|\.(zip|tar|gz|7z|rar)$)", re.I)


def falha(msg):
    sys.exit(f"ERRO: {msg}")


def validar_habilidade(pasta: Path):
    skill = pasta / "SKILL.md"
    if not skill.is_file():
        falha(f"{pasta.name} não tem SKILL.md")
    texto = skill.read_text(encoding="utf-8")
    m = re.match(r"^---\n(.*?)\n---\n", texto, re.S)
    if not m:
        falha(f"{pasta.name}/SKILL.md sem frontmatter")
    campos = dict(l.split(":", 1) for l in m.group(1).splitlines() if ":" in l)
    nome = campos.get("name", "").strip()
    if not nome or len(nome) > 80 or not campos.get("description", "").strip():
        falha(f"{pasta.name}/SKILL.md precisa de name (até 80) e description")
    arquivos = [p for p in pasta.rglob("*") if p.is_file()]
    if len(arquivos) > 200 or sum(p.stat().st_size for p in arquivos) > 10 * 1024 * 1024:
        falha(f"{pasta.name} passou de 200 arquivos ou 10 MB")
    for p in arquivos:
        if PROIBIDOS.search(p.name):
            falha(f"arquivo proibido na habilidade {pasta.name}: {p.name}")


def main():
    hoje = dt.date.today().isoformat()
    destino_dir = Path(os.environ.get("IBI_SAIDA", Path.home() / "Downloads"))
    destino_dir.mkdir(parents=True, exist_ok=True)
    final = destino_dir / f"openbot-escritorio-ibiapaba-{hoje}.zip"

    with tempfile.TemporaryDirectory() as tmp:
        raiz = Path(tmp) / "pacote"
        raiz.mkdir()
        manifesto_agentes = []
        chaves = set()
        for a in AGENTES:
            k = a["key"]
            if not re.fullmatch(r"[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?", k) or k in chaves:
                falha(f"key inválida ou repetida: {k}")
            chaves.add(k)
            if len(a["name"]) > 80 or len(a.get("title", "")) > 120:
                falha(f"{k}: nome ou título longo demais")
            if len(a["description"]) > 2000:
                falha(f"{k}: descrição com {len(a['description'])} caracteres (máximo 2000)")
            if len(a["memories"]) > 64 or any(len(m) > 500 for m in a["memories"]):
                falha(f"{k}: memórias fora do limite")
            if len(a["skills"]) > 32 or len(a["routines"]) > 64:
                falha(f"{k}: habilidades ou rotinas demais")

            caminhos = []
            for s in a["skills"]:
                origem = HABILIDADES / s
                validar_habilidade(origem)
                rel = f"agents/{k}/skills/{s}"
                shutil.copytree(origem, raiz / rel, ignore=shutil.ignore_patterns("__pycache__", "*.pyc", ".git", "node_modules"))
                caminhos.append(rel)

            rotinas = []
            for r in a["routines"]:
                if len(r["name"]) > 80:
                    falha(f"{k}: nome de rotina longo: {r['name']}")
                rotinas.append({
                    "name": r["name"],
                    "instruction": r["instruction"],
                    "active": r.get("active", True),
                    "timezone": FUSO,
                    "schedule": {"kind": "custom", "expression": r["cron"]},
                })

            manifesto_agentes.append({
                "key": k,
                "name": a["name"],
                "title": a.get("title", ""),
                "description": a["description"],
                "avatar": None,
                "skills": caminhos,
                "routines": rotinas,
                "memories": a["memories"],
                "files": None,
            })

        manifesto = {
            "format": "openbot-agent-import",
            "version": 1,
            "source": {"app": "hermes-agent", "exportedAt": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")},
            "agents": manifesto_agentes,
        }
        # O manifesto é escrito por último, como pede o formato.
        (raiz / "openbot-import.json").write_text(json.dumps(manifesto, ensure_ascii=False, indent=2), encoding="utf-8")

        base = Path(tmp) / "saida"
        zip_tmp = Path(shutil.make_archive(str(base), "zip", str(raiz)))
        parte = final.with_name(final.name + ".part")
        shutil.copyfile(zip_tmp, parte)
        os.replace(parte, final)  # troca de uma vez: o OpenBot nunca lê um arquivo pela metade

    print(f"Arquivo gerado: {final}")
    for a in manifesto_agentes:
        print(f"  - {a['name']}: {len(a['skills'])} habilidades, {len(a['routines'])} rotinas, {len(a['memories'])} memórias, descrição {len(a['description'])} caracteres")


if __name__ == "__main__":
    main()
