#!/usr/bin/env bash
# One-time server preparation for BrickHouse (Ubuntu 22.04/24.04, amd64 or arm64; Oracle Cloud included).
# Installs Docker, opens ports 80/443 in the OS firewall, creates /opt/brickhouse and writes
# deploy/.env with fresh random secrets. Safe to run again: an existing .env is kept.
#
#   curl -fsSL https://raw.githubusercontent.com/Maksikos-ctrl/LegoSocialNetwork/master/deploy/setup-server.sh \
#     | sudo bash -s -- <domain> <your-email>
set -euo pipefail

DOMAIN="${1:?usage: setup-server.sh <domain> <email>}"
EMAIL="${2:?usage: setup-server.sh <domain> <email>}"
APP_DIR="${APP_DIR:-/opt/brickhouse}"
APP_USER="${APP_USER:-${SUDO_USER:-ubuntu}}"

if [ "$(id -u)" -ne 0 ]; then echo "run with sudo" >&2; exit 1; fi

echo "==> Docker"
if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sh
fi
usermod -aG docker "$APP_USER"
systemctl enable --now docker

echo "==> Firewall: allow 80 and 443"
# Oracle's Ubuntu images ship iptables rules that reject everything except SSH,
# even after the ports are opened in the cloud console.
if command -v iptables >/dev/null; then
  for port in 80 443; do
    iptables -C INPUT -p tcp --dport "$port" -j ACCEPT 2>/dev/null \
      || iptables -I INPUT 5 -p tcp --dport "$port" -m state --state NEW -j ACCEPT 2>/dev/null \
      || iptables -I INPUT -p tcp --dport "$port" -j ACCEPT
  done
  iptables -C INPUT -p udp --dport 443 -j ACCEPT 2>/dev/null || iptables -I INPUT -p udp --dport 443 -j ACCEPT
  if command -v netfilter-persistent >/dev/null; then netfilter-persistent save; fi
fi
if command -v ufw >/dev/null && ufw status | grep -q active; then
  ufw allow 80/tcp; ufw allow 443/tcp; ufw allow 443/udp
fi

echo "==> Swap (helps on 1-2 GB machines)"
if [ "$(swapon --show | wc -l)" -eq 0 ] && [ "$(free -m | awk '/Mem:/{print $2}')" -lt 3000 ]; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "==> $APP_DIR"
mkdir -p "$APP_DIR/deploy"
ENV_FILE="$APP_DIR/deploy/.env"
rand() { head -c "$1" /dev/urandom | base64 | tr -d '/+=\n'; }
if [ ! -f "$ENV_FILE" ]; then
  ADMIN_PASSWORD="$(rand 12)"
  cat > "$ENV_FILE" <<ENV
DOMAIN=$DOMAIN
ACME_EMAIL=$EMAIL
POSTGRES_PASSWORD=$(rand 24)
JWT_SECRET=$(head -c 32 /dev/urandom | base64)
ADMIN_EMAIL=$EMAIL
ADMIN_PASSWORD=$ADMIN_PASSWORD
IMAGE_TAG=latest
DEMO_ORDER_PROGRESS=true
DEMO_COMMUNITY=true
MAIL_ENABLED=false
ANTHROPIC_API_KEY=
STRIPE_SECRET_KEY=
STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=
ENV
  chmod 600 "$ENV_FILE"
  echo
  echo "   Admin login for https://$DOMAIN : $EMAIL / $ADMIN_PASSWORD"
  echo "   (also stored in $ENV_FILE)"
  echo
else
  echo "   $ENV_FILE already exists, kept as is"
fi
chown -R "$APP_USER:$APP_USER" "$APP_DIR"

echo "==> Done. Next: add the GitHub secrets and run the Deploy workflow (docs/DEPLOY.md)."
