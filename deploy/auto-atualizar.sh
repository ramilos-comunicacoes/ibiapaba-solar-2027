#!/bin/bash
# Chamado pelo timer ibiapaba-atualizar: se houver commit novo no GitHub, baixa e reinstala.
# Ver o que aconteceu:  journalctl -u ibiapaba-atualizar -n 50
set -euo pipefail
APP=/opt/ibiapaba-solar
cd "$APP"
git config core.fileMode false
git fetch -q origin main
ATUAL=$(git rev-parse HEAD)
NOVO=$(git rev-parse origin/main)
[ "$ATUAL" = "$NOVO" ] && exit 0
echo "Atualizando ${ATUAL:0:7} -> ${NOVO:0:7}"
# Atualiza o código antes de rodar o instalador, para ele já rodar na versão nova.
git merge -q --ff-only origin/main
exec bash "$APP/deploy/instalar.sh"
