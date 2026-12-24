#!/bin/sh
# Copy the game into its own folder and add one nginx site file.
# Does not reload nginx, does not open a new port, and does not edit other sites.
set -eu

ROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"
DEST="${WYR_DEST:-/var/www/wouldyourather}"
SITE="wouldyourather.conf"

install -d "$DEST"
cp "$ROOT/index.html" \
  "$ROOT/style.css" \
  "$ROOT/game.js" \
  "$ROOT/cards.js" \
  "$ROOT/zh.js" \
  "$ROOT/ui.js" \
  "$ROOT/favicon.svg" \
  "$ROOT/apple-touch-icon.png" \
  "$ROOT/manifest.webmanifest" \
  "$ROOT/robots.txt" \
  "$ROOT/VERSION" \
  "$DEST/"

if [ -d /etc/nginx/sites-available ]; then
  cp "$ROOT/deploy/nginx.conf" "/etc/nginx/sites-available/$SITE"
  if [ -d /etc/nginx/sites-enabled ]; then
    ln -sfn "/etc/nginx/sites-available/$SITE" "/etc/nginx/sites-enabled/$SITE"
  fi
elif [ -d /etc/nginx/conf.d ]; then
  cp "$ROOT/deploy/nginx.conf" "/etc/nginx/conf.d/$SITE"
else
  echo "Nginx site folder not found."
  echo "The game files are in $DEST."
  echo "Copy deploy/nginx.conf into the nginx config yourself."
  exit 0
fi

nginx -t
echo ""
echo "Config test passed. Nginx was not reloaded."
echo "This server shows the site with Caddy: systemctl reload caddy"
echo "Reload nginx only if nginx is already the running web server."
echo "Files: $DEST"
echo "Site: wouldyourather.speakeng.app"
