# Запуск BrickHouse на Azure for Students

Итог: магазин открывается по адресу вида `https://brickhouse.westeurope.cloudapp.azure.com` с настоящим HTTPS, а каждый merge в `master` после зелёного CI выкатывается на сервер сам.

Стоимость: сервер оплачивается из студенческого кредита Azure ($100 на 12 месяцев, карта не нужна). `B2ats_v2` или `B1ms` с 2 ГБ памяти стоят примерно $8–16 в месяц, то есть кредита хватит на несколько месяцев. Бесплатный `B1s` (750 часов в месяц) тоже подойдёт, но в нём 1 ГБ памяти, и сайт будет работать заметно медленнее.

Шаги 1–2 выполняются в портале Azure, 3–4 в терминале на сервере, 5–6 в GitHub.

## 1. Виртуальная машина

[portal.azure.com](https://portal.azure.com) → **Virtual machines → Create → Azure virtual machine**.

**Basics**

| Поле | Значение |
|---|---|
| Subscription | **Azure for Students** |
| Resource group | Create new → `brickhouse` |
| Virtual machine name | `brickhouse` |
| Region | ближайший, например **(Europe) West Europe** или **North Europe**; если размер недоступен, выберите другой |
| Availability options | No infrastructure redundancy required |
| Security type | Standard |
| Image | **Ubuntu Server 24.04 LTS – x64 Gen2** |
| Size | **B2ats_v2** или **B1ms** (2 GiB) через «See all sizes» |
| Authentication type | **SSH public key** |
| Username | `azureuser` |
| SSH public key source | Generate new key pair, Key pair name `brickhouse_key` |
| Public inbound ports | **Allow selected ports**: **SSH (22), HTTP (80), HTTPS (443)** |

**Disks**: OS disk type **Standard SSD**, этого достаточно.

**Networking**: оставьте по умолчанию (новая сеть и Public IP).

**Review + create → Create** → **Download private key and create resource**. Сохраните файл `brickhouse_key.pem`, второй раз его скачать нельзя.

## 2. Домен (DNS-имя Azure)

Когда развёртывание закончится: **Go to resource** → в блоке **Essentials** у пункта **DNS name** нажмите **Not configured** → **DNS name label** = `brickhouse` (любое свободное имя) → **Save**.

На странице машины (**Overview**) будут:
* **Public IP address**, дальше `IP`;
* **DNS name** вида `brickhouse.westeurope.cloudapp.azure.com`, дальше `DOMAIN`.

> Чтобы IP не сменился после остановки машины: нажмите на Public IP → **Configuration** → Assignment **Static** → Save. DNS-имя от этого не зависит, но статический IP нужен для GitHub (`DEPLOY_HOST`).

## 3. Подготовка сервера

С вашего компьютера (Windows: PowerShell, ключ лежит в Загрузках):

```powershell
ssh -i $HOME\Downloads\brickhouse_key.pem azureuser@IP
```

> Если Windows ругается «UNPROTECTED PRIVATE KEY FILE», выполните один раз:
> `icacls $HOME\Downloads\brickhouse_key.pem /inheritance:r /grant:r "$($env:USERNAME):R"`

На сервере одной командой: Docker, файл подкачки на 2 ГБ, папка `/opt/brickhouse` и файл со случайными паролями:

```bash
curl -fsSL https://raw.githubusercontent.com/Maksikos-ctrl/LegoSocialNetwork/master/deploy/setup-server.sh \
  | sudo bash -s -- DOMAIN ваш@email
```

В конце скрипт напечатает **логин и пароль администратора** магазина. Сохраните их (они также лежат в `/opt/brickhouse/deploy/.env`).

## 4. Ключ для автодеплоя

Там же на сервере:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/github_deploy -N "" -C github-deploy
cat ~/.ssh/github_deploy.pub >> ~/.ssh/authorized_keys

echo "----- DEPLOY_SSH_KEY -----"; cat ~/.ssh/github_deploy
echo "----- DEPLOY_KNOWN_HOSTS -----"
for f in /etc/ssh/ssh_host_*_key.pub; do echo "IP $(cut -d' ' -f1,2 "$f")"; done
```

В последней строке замените `IP` на настоящий адрес сервера перед запуском. Оба блока понадобятся на следующем шаге.

## 5. Настройки в GitHub

Репозиторий → **Settings → Secrets and variables → Actions**.

Вкладка **Secrets** → **New repository secret**:

| Name | Value |
|---|---|
| `DEPLOY_SSH_KEY` | весь приватный ключ, от `-----BEGIN OPENSSH PRIVATE KEY-----` до `-----END ...-----` включительно |
| `DEPLOY_KNOWN_HOSTS` | строки из блока `DEPLOY_KNOWN_HOSTS` |

Вкладка **Variables** → **New repository variable**:

| Name | Value |
|---|---|
| `DEPLOY_HOST` | `IP` |
| `DEPLOY_DOMAIN` | `DOMAIN`, например `brickhouse.westeurope.cloudapp.azure.com` |
| `DEPLOY_USER` | `azureuser` |

## 6. Первый деплой

**Actions → Deploy → Run workflow → Run workflow**. Через 5–10 минут шаг «Check the site answers» станет зелёным, и сайт откроется по адресу `https://DOMAIN`.

Дальше ничего делать не нужно: каждый merge в `master` после зелёного CI выкатывается сам.

## Если что-то не так

| Симптом | Что проверить |
|---|---|
| Деплой падает на «Set up SSH» или «Copy compose files» | `DEPLOY_SSH_KEY` вставлен целиком; `DEPLOY_USER` = `azureuser`; `DEPLOY_HOST` верный |
| Сайт не открывается вообще | VM → **Networking** → есть правила Allow для портов 80 и 443 |
| Ошибка сертификата | логи Caddy: `cd /opt/brickhouse && docker compose -f docker-compose.prod.yml --env-file deploy/.env logs caddy`. Если Let's Encrypt упёрся в лимит, Caddy сам попробует ZeroSSL через несколько минут |
| API не стартует или сайт медленный | `... logs api` той же командой; `free -h` (подкачка должна быть включена) |

Чтобы не тратить кредит, пока сайт не нужен: VM → **Stop** (при остановке через портал машина не оплачивается, платится только диск, это копейки).

Резервные копии базы, откат на старую версию и прочие команды описаны в [DEPLOY.md](DEPLOY.md#everyday-operations).
