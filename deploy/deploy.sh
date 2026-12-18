#!/usr/bin/env sh
# Runs on the server (the deploy workflow calls it over SSH; you can run it by hand too).
# Usage: deploy/deploy.sh [image-tag]   default: latest
set -eu
cd "$(dirname "$0")/.."

TAG="${1:-latest}"
COMPOSE="docker compose -f docker-compose.prod.yml --env-file deploy/.env"

if [ ! -f deploy/.env ]; then
  echo "deploy/.env is missing: copy deploy/.env.example and fill it in" >&2
  exit 1
fi

# remember the tag so a plain `up -d` or a reboot keeps running the same version
if grep -q '^IMAGE_TAG=' deploy/.env; then
  sed -i "s/^IMAGE_TAG=.*/IMAGE_TAG=$TAG/" deploy/.env
else
  echo "IMAGE_TAG=$TAG" >> deploy/.env
fi

[ -n "${SKIP_PULL:-}" ] || $COMPOSE pull api web
$COMPOSE up -d --remove-orphans

echo "waiting for the api to become healthy..."
i=0
while [ $i -lt 60 ]; do
  status=$($COMPOSE ps --format '{{.Health}}' api 2>/dev/null || true)
  if [ "$status" = "healthy" ]; then
    echo "deployed $TAG"
    docker image prune -f >/dev/null
    exit 0
  fi
  i=$((i + 1))
  sleep 5
done

echo "api did not become healthy, last log lines:" >&2
$COMPOSE logs --tail 80 api >&2
exit 1
