#!/bin/bash
# Instala ou atualiza o site e o sistema da Ibiapaba Solar numa VPS Ubuntu que já usa nginx.
# Não mexe nos outros sites do servidor.
# Uso:  sudo bash /opt/ibiapaba-solar/deploy/instalar.sh
set -euo pipefail

DOMINIO=ibiapabasolar.duckdns.org
REPO=https://github.com/ramilos-comunicacoes/ibiapaba-solar-2027.git
APP=/opt/ibiapaba-solar
DADOS=/var/lib/ibiapaba-solar
PORTA=3080

[ "$(id -u)" = 0 ] || { echo "Rode com sudo."; exit 1; }

echo "== Conferindo a porta $PORTA"
if ss -ltn "( sport = :$PORTA )" | grep -q LISTEN && ! systemctl is-active --quiet ibiapaba-gestao; then
  echo "A porta $PORTA já está em uso por outro programa. Mude PORTA neste script e no .service."; exit 1
fi

echo "== Node.js"
precisa_node=1
if command -v node >/dev/null; then
  node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>22||(a===22&&b>=13)?0:1)' && precisa_node=0
fi
if [ $precisa_node = 1 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
faltam=""
for p in git sqlite3 certbot python3-certbot-nginx curl; do dpkg -s "$p" >/dev/null 2>&1 || faltam="$faltam $p"; done
[ -z "$faltam" ] || apt-get install -y $faltam >/dev/null
node -v

echo "== Código"
id ibiapaba >/dev/null 2>&1 || useradd --system --home "$APP" --shell /usr/sbin/nologin ibiapaba
if [ -d "$APP/.git" ]; then git -C "$APP" config core.fileMode false; git -C "$APP" pull --ff-only; else git clone "$REPO" "$APP"; fi
mkdir -p "$DADOS" && chown ibiapaba "$DADOS" && chmod 700 "$DADOS"

echo "== Serviço do sistema"
cp "$APP/deploy/ibiapaba-gestao.service" /etc/systemd/system/
systemctl daemon-reload
systemctl enable ibiapaba-gestao >/dev/null
systemctl restart ibiapaba-gestao
sleep 2
for i in 1 2 3 4 5; do curl -fsS -o /dev/null "http://127.0.0.1:$PORTA/api/versao" && break; sleep 2; done
systemctl is-active --quiet ibiapaba-gestao && curl -fsS -o /dev/null "http://127.0.0.1:$PORTA/api/versao" \
  || { journalctl -u ibiapaba-gestao -n 30 --no-pager; exit 1; }

echo "== nginx"
# Na primeira vez copia o arquivo; depois que o certbot acrescenta o HTTPS, não sobrescreve.
if [ ! -f /etc/nginx/sites-available/ibiapaba ] || ! grep -q "managed by Certbot" /etc/nginx/sites-available/ibiapaba; then
  cp "$APP/deploy/nginx-ibiapaba.conf" /etc/nginx/sites-available/ibiapaba
fi
ln -sf /etc/nginx/sites-available/ibiapaba /etc/nginx/sites-enabled/ibiapaba
if ! nginx -t; then
  # Tira a configuração com problema para não derrubar os outros sites da VPS.
  rm -f /etc/nginx/sites-enabled/ibiapaba
  echo "A configuração do nginx deu erro e foi desativada. Os outros sites continuam normais."
  exit 1
fi
systemctl reload nginx

echo "== HTTPS (Let's Encrypt)"
if [ ! -d "/etc/letsencrypt/live/$DOMINIO" ]; then
  certbot --nginx -d "$DOMINIO" -d "gestao.$DOMINIO" --redirect
fi

echo "== Atualização automática (a cada 2 minutos puxa o GitHub)"
cp "$APP/deploy/ibiapaba-atualizar.service" "$APP/deploy/ibiapaba-atualizar.timer" /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now ibiapaba-atualizar.timer >/dev/null

echo "== Backup diário"
( crontab -l 2>/dev/null | grep -v ibiapaba-solar/deploy/backup.sh; echo "0 3 * * * $APP/deploy/backup.sh" ) | crontab -

echo
echo "Pronto."
echo "  Site:    https://$DOMINIO"
echo "  Sistema: https://gestao.$DOMINIO"
if [ -f "$DADOS/PRIMEIRO_ACESSO.txt" ]; then
  echo
  echo "Primeiro acesso (troque a senha ao entrar e depois apague o arquivo $DADOS/PRIMEIRO_ACESSO.txt):"
  cat "$DADOS/PRIMEIRO_ACESSO.txt"
fi
