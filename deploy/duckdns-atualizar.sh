#!/bin/sh
# Mantém o DuckDNS apontando para o IP da VPS. Agende no cron a cada 5 minutos:
#   */5 * * * * /opt/ibiapaba-solar/deploy/duckdns-atualizar.sh >/dev/null 2>&1
# Preencha DUCKDNS_DOMINIO e DUCKDNS_TOKEN em /etc/ibiapaba-duckdns.env (não vai para o Git).
. /etc/ibiapaba-duckdns.env
curl -fsS "https://www.duckdns.org/update?domains=${DUCKDNS_DOMINIO}&token=${DUCKDNS_TOKEN}&ip=" -o /var/log/duckdns.log
