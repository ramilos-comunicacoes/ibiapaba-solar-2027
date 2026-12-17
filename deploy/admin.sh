#!/bin/bash
# Define o administrador principal e os CPFs da diretoria.  Uso: sudo bash /opt/ibiapaba-solar/deploy/admin.sh
# Roda como o usuário do serviço para não bagunçar as permissões do banco.
set -e
cd /opt/ibiapaba-solar/sistema
exec sudo -u ibiapaba env IBI_DADOS=/var/lib/ibiapaba-solar node --no-warnings admin.js
