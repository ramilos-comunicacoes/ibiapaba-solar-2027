#!/bin/sh
# Cópia diária do banco (cron: 0 3 * * * /opt/ibiapaba-solar/deploy/backup.sh)
# Mantém 30 dias. Copie a pasta de backups para fora da VPS de vez em quando.
set -e
DESTINO=/var/backups/ibiapaba-solar
mkdir -p "$DESTINO"
sqlite3 /var/lib/ibiapaba-solar/ibiapaba.db ".backup '$DESTINO/ibiapaba-$(date +%F).db'"
find "$DESTINO" -name 'ibiapaba-*.db' -mtime +30 -delete
