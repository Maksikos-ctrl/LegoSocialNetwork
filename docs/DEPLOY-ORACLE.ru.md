# Запуск BrickHouse бесплатно: Oracle Cloud + DuckDNS

Итог: магазин открывается по адресу вида `https://brickhouse.duckdns.org` с настоящим HTTPS, а каждый пуш в `master` после зелёного CI сам выкатывается на сервер. Стоимость 0 €: Oracle Cloud Always Free даёт ARM-сервер (до 4 ядер и 24 ГБ памяти) бессрочно, DuckDNS даёт бесплатный поддомен.

Займёт примерно 30 минут. Шаги 1–3 делаются в браузере, 4–5 в терминале на сервере, 6–7 в GitHub.

## 1. Аккаунт Oracle Cloud

1. Зарегистрируйтесь на <https://www.oracle.com/cloud/free/> (кнопка «Start for free»).
2. Нужна банковская карта для проверки личности. Деньги за Always Free ресурсы не списываются.
3. **Home Region** выбирается один раз и навсегда. Берите ближайший, но не самый популярный: во Франкфурте и Лондоне свободные ARM-машины часто заканчиваются. Хорошие варианты для Европы: Amsterdam, Stockholm, Milan, Marseille, Zurich.

> Совет: после регистрации можно перейти на тариф Pay As You Go (Billing → Upgrade). Бесплатные ресурсы остаются бесплатными, зато Oracle перестаёт выключать «простаивающие» бесплатные машины и реже пишет «Out of capacity».

## 2. Сервер

**Compute → Instances → Create instance**:

| Поле | Значение |
|---|---|
| Name | `brickhouse` |
| Image | **Canonical Ubuntu 24.04** (кнопка «Change image») |
| Shape | «Change shape» → **Ampere** → `VM.Standard.A1.Flex`, **2 OCPU, 12 GB** (бесплатно до 4 OCPU / 24 GB в сумме) |
| Networking | создать новую VCN и **public subnet**, галочка **Assign a public IPv4 address** |
| SSH keys | «Generate a key pair for me» → **скачайте приватный ключ** (файл `.key`) |

Нажмите **Create**. Если пишет «Out of capacity», выберите другой Availability Domain в том же окне или повторите через час.

Когда машина станет **Running**, скопируйте её **Public IP address** со страницы инстанса. Дальше он обозначен как `IP`.

## 3. Порты 80 и 443 и домен

**Порты.** На странице инстанса нажмите на ссылку **Subnet** → вкладка **Security** → **Default Security List** → **Add Ingress Rules**:

* Source CIDR `0.0.0.0/0`, IP Protocol **TCP**, Destination Port Range `80,443` → **Add**.

**Домен.** Зайдите на <https://www.duckdns.org> (вход через GitHub или Google), впишите имя поддомена, например `brickhouse`, нажмите **add domain**, затем в поле **current ip** впишите `IP` и нажмите **update ip**. Адрес сайта будет `brickhouse.duckdns.org` (дальше `DOMAIN`).

## 4. Подготовка сервера

С вашего компьютера (ключ из шага 2):

```bash
chmod 600 ~/Downloads/ssh-key-*.key
ssh -i ~/Downloads/ssh-key-*.key ubuntu@IP
```

На сервере одной командой: Docker, открытие портов во встроенном файрволе Ubuntu (на Oracle он по умолчанию всё блокирует), папка `/opt/brickhouse` и файл с секретами:

```bash
curl -fsSL https://raw.githubusercontent.com/Maksikos-ctrl/LegoSocialNetwork/master/deploy/setup-server.sh \
  | sudo bash -s -- DOMAIN ваш@email
```

В конце скрипт напечатает **логин и пароль администратора** магазина. Сохраните их (они также лежат в `/opt/brickhouse/deploy/.env`).

## 5. Ключ для автодеплоя

Там же на сервере:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/github_deploy -N "" -C github-deploy
cat ~/.ssh/github_deploy.pub >> ~/.ssh/authorized_keys

echo "----- DEPLOY_SSH_KEY -----"; cat ~/.ssh/github_deploy
echo "----- DEPLOY_KNOWN_HOSTS -----"
for f in /etc/ssh/ssh_host_*_key.pub; do echo "IP $(cut -d' ' -f1,2 "$f")"; done
```

В последней строке замените `IP` на настоящий адрес сервера перед запуском. Оба блока понадобятся на следующем шаге.

## 6. Настройки в GitHub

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
| `DEPLOY_DOMAIN` | `DOMAIN`, например `brickhouse.duckdns.org` |
| `DEPLOY_USER` | `ubuntu` |

## 7. Первый деплой

**Actions → Deploy → Run workflow → Run workflow**. Через 5–10 минут (первая сборка образов под ARM самая долгая) шаг «Check the site answers» станет зелёным, и сайт откроется по адресу `https://DOMAIN`.

Дальше ничего делать не нужно: каждый merge в `master` после зелёного CI выкатывается сам.

## Если что-то не так

| Симптом | Что проверить |
|---|---|
| Деплой падает на «Set up SSH» или «Copy compose files» | `DEPLOY_SSH_KEY` вставлен целиком; `DEPLOY_USER` = `ubuntu`; `DEPLOY_HOST` верный |
| Сайт не открывается вообще | правило для портов 80,443 в Security List (шаг 3); `sudo iptables -L INPUT -n` показывает ACCEPT для 80 и 443 выше строки REJECT |
| Ошибка сертификата | DuckDNS указывает на правильный IP: `ping DOMAIN`; логи: `cd /opt/brickhouse && docker compose -f docker-compose.prod.yml --env-file deploy/.env logs caddy` |
| API не стартует | `... logs api` той же командой |

Резервные копии базы, откат на старую версию и прочие команды описаны в [DEPLOY.md](DEPLOY.md#everyday-operations).
