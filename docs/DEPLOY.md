# Deploying BrickHouse to the internet

The production stack is one small Linux server running Docker:

```
internet ──443──▶ Caddy (Let's Encrypt HTTPS) ──▶ web (nginx + React) ──/api──▶ api (Spring Boot) ──▶ Postgres
```

* **HTTPS** is automatic: Caddy gets and renews the certificate for your domain, redirects http to https and `www.` to the bare domain.
* **Auto-deploy**: every push to `master` runs CI; when it passes, the `Deploy` workflow builds the `api` and `web` images, pushes them to GitHub Container Registry (`ghcr.io/maksikos-ctrl/legosocialnetwork-api|web`, tagged with the commit sha and `latest`) and rolls them out over SSH. The workflow waits until the api reports healthy and then checks `https://<domain>/api/v1/actuator/health`.
* **Secrets** stay on the server in `deploy/.env`; GitHub only holds the SSH key.
* Postgres is not published to the internet; data, uploaded photos and certificates live in Docker volumes.

Files: [`docker-compose.prod.yml`](../docker-compose.prod.yml), [`deploy/Caddyfile`](../deploy/Caddyfile), [`deploy/.env.example`](../deploy/.env.example), [`deploy/deploy.sh`](../deploy/deploy.sh), [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml).

## 1. Server

Any VPS with 2 GB RAM, Ubuntu 24.04 and a public IPv4 is enough (the JVM and Postgres together use about 1 GB). Images are built for both amd64 and arm64. Step-by-step guides in Russian: [Azure for Students](DEPLOY-AZURE.ru.md) (x64 VM, Azure DNS name) and [Oracle Cloud Always Free](DEPLOY-ORACLE.ru.md) (ARM VM, DuckDNS). Paid options: Hetzner CX22, Netcup VPS, DigitalOcean / Vultr basic droplet.

`deploy/setup-server.sh <domain> <email>` (run with sudo) does the server part below in one go: Docker, OS firewall, `/opt/brickhouse` and a `deploy/.env` with random secrets.

Open ports 22, 80 and 443 in the provider's firewall, then on the server:

```bash
curl -fsSL https://get.docker.com | sh
adduser --disabled-password --gecos "" deploy
usermod -aG docker deploy
mkdir -p /opt/brickhouse/deploy && chown -R deploy:deploy /opt/brickhouse
```

## 2. Domain

Create an `A` record for your domain (and `www`, optional) pointing at the server's IP. No domain yet? A free subdomain from [DuckDNS](https://www.duckdns.org) works too (`DOMAIN=myshop.duckdns.org`).

## 3. Secrets on the server

```bash
su - deploy
cd /opt/brickhouse
# the first deploy copies .env.example here; or create it by hand now:
nano deploy/.env        # fill in from deploy/.env.example
chmod 600 deploy/.env
```

Required: `DOMAIN`, `ACME_EMAIL`, `POSTGRES_PASSWORD` (`openssl rand -base64 24`), `JWT_SECRET` (`openssl rand -base64 32`), `ADMIN_EMAIL`, `ADMIN_PASSWORD`. Optional: Stripe keys (webhook URL `https://<domain>/api/v1/payments/stripe/webhook`), SMTP for real emails (Brevo, Mailgun, Resend... on port 587), Rebrickable, and `DEMO_ORDER_PROGRESS=false` for a real shop.

## 4. GitHub

Make an SSH key just for deploys and allow it on the server:

```bash
ssh-keygen -t ed25519 -f brickhouse_deploy -N ""
ssh-copy-id -i brickhouse_deploy.pub deploy@<server-ip>
ssh-keyscan <server-ip>          # output goes into DEPLOY_KNOWN_HOSTS
```

In the repository, **Settings → Secrets and variables → Actions**:

| Kind | Name | Value |
|---|---|---|
| Secret | `DEPLOY_SSH_KEY` | contents of `brickhouse_deploy` (the private key) |
| Secret | `DEPLOY_KNOWN_HOSTS` | output of `ssh-keyscan` (recommended; without it the host key is trusted on first use) |
| Variable | `DEPLOY_HOST` | server IP or hostname. **Deploys are skipped until this is set** |
| Variable | `DEPLOY_DOMAIN` | your domain, for the post-deploy check and the environment link |
| Variable | `DEPLOY_USER` | optional, default `deploy` |
| Variable | `DEPLOY_PORT` | optional, default `22` |
| Variable | `DEPLOY_PATH` | optional, default `/opt/brickhouse` |

The images are private packages linked to the repository; the deploy job logs the server into GHCR with its short-lived workflow token for each pull, so no registry password is stored on the server.

## 5. First deploy

**Actions → Deploy → Run workflow** (or push to `master`). The first start takes a minute or two: Postgres initialises, the api creates the schema and the demo catalog, and Caddy requests the certificate. Then open `https://<domain>`.

## Everyday operations

All commands on the server, in `/opt/brickhouse`:

```bash
C="docker compose -f docker-compose.prod.yml --env-file deploy/.env"
$C ps                       # status
$C logs -f api              # api logs
sh deploy/deploy.sh <sha>   # roll back (or forward) to any commit that has images
$C restart api              # after editing deploy/.env
```

Backups (add to the deploy user's crontab, then copy the files off the server):

```bash
0 3 * * * cd /opt/brickhouse && docker compose -f docker-compose.prod.yml --env-file deploy/.env exec -T postgres pg_dump -U brickhouse brickhouse | gzip > ~/backup-$(date +\%F).sql.gz && find ~ -name 'backup-*.sql.gz' -mtime +14 -delete
```

Restore: `gunzip -c backup.sql.gz | $C exec -T postgres psql -U brickhouse brickhouse`.

## Trying the production stack locally

Build the images yourself and run the same compose file with `DOMAIN=localhost` (Caddy then uses its own local certificate):

```bash
docker build -t local/bh-api:dev backend && docker build -t local/bh-web:dev frontend
cp deploy/.env.example deploy/.env   # set DOMAIN=localhost, IMAGE_REGISTRY=local/bh, IMAGE_TAG=dev and the secrets
SKIP_PULL=1 sh deploy/deploy.sh dev
curl -k https://localhost/api/v1/actuator/health
```
