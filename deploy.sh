#!/usr/bin/env bash
set -Eeuo pipefail

COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"
ENV_FILE="${ENV_FILE:-.env}"
# Потолок ожидания бэкенда. Больше, чем start_period healthcheck'а (90 с в
# docker-compose.prod.yml): на холодной БД сначала прогоняются миграции.
HEALTH_TIMEOUT="${HEALTH_TIMEOUT:-240}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Missing $ENV_FILE. Copy .env.example and fill production values." >&2
  exit 1
fi

compose() { docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" "$@"; }

# Ждёт healthcheck контейнера бэкенда; при провале печатает его лог и
# возвращает 1 (а не exit): rolling-подмене ниже нужно убрать за собой
# неудачный новый контейнер, оставив старый обслуживать трафик.
wait_backend_healthy() {
  local cid="$1" status restarts deadline=$((SECONDS + HEALTH_TIMEOUT))
  echo "Ждём healthcheck бэкенда ${cid:0:12} (до ${HEALTH_TIMEOUT} с)…"
  while :; do
    status="$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{end}}' "$cid" 2>/dev/null || true)"
    restarts="$(docker inspect -f '{{.RestartCount}}' "$cid" 2>/dev/null || echo 0)"

    # Контейнер свежесозданный, поэтому счётчик начинался с нуля: любой
    # перезапуск здесь означает, что процесс умер (restart: unless-stopped
    # поднял его снова). Ждать healthy в таком цикле бессмысленно.
    if [[ "$restarts" != "0" ]]; then
      echo "backend перезапускался ${restarts} раз(а) — процесс падает на старте. Последние строки лога:" >&2
      docker logs --tail=80 "$cid" >&2
      return 1
    fi

    case "$status" in
      healthy)
        echo "backend: healthy"
        return 0
        ;;
      unhealthy)
        # start_period уже истёк, а проверки продолжают падать — это не гонка.
        echo "backend: unhealthy. Последние строки лога:" >&2
        docker logs --tail=80 "$cid" >&2
        return 1
        ;;
    esac
    if ((SECONDS >= deadline)); then
      echo "backend не стал healthy за ${HEALTH_TIMEOUT} с (статус: ${status:-нет данных}). Последние строки лога:" >&2
      docker logs --tail=80 "$cid" >&2
      return 1
    fi
    sleep 5
  done
}

nginx_reload() { compose exec -T nginx nginx -s reload 2>/dev/null; }

compose config --quiet
compose build --pull

# ─────────────────── подмена бэкенда без простоя ───────────────────
# Простой `up -d` сначала гасит старый backend, потом поднимает новый, и всё
# окно (alembic + загрузка воркеров gunicorn, 12+ с) nginx отвечает 502 — на
# проде это пачки тостов «Ошибка запроса (502)» на каждом деплое (2026-10-21).
# Поэтому новый контейнер поднимается РЯДОМ со старым (--scale +1
# --no-recreate), и только когда он healthy, старый уходит. nginx резолвит
# `backend` во все адреса сервиса (Docker DNS отдаёт по A-записи на
# контейнер), так что после reload ходит в оба; на остановленный старый
# получает connection refused и переспрашивает живой (proxy_next_upstream).
# Миграции новый образ катит, пока старый ещё обслуживает запросы, — они
# должны быть совместимы со старым кодом (добавить колонку — да, переименовать
# — в два деплоя).
# shellcheck disable=SC2207  # ID контейнеров без пробелов
old_backends=($(compose ps -q backend))
# Тот же образ и тот же конфиг — подменять нечего: `up -d` ниже backend не
# тронет, как и раньше при деплое одного фронта.
backend_changed=1
if ((${#old_backends[@]} == 1)) &&
  [[ "$(docker inspect -f '{{.Image}}' "${old_backends[0]}")" == "$(docker image inspect -f '{{.Id}}' music-service/backend:prod)" ]] &&
  [[ "$(docker inspect -f '{{index .Config.Labels "com.docker.compose.config-hash"}}' "${old_backends[0]}")" == "$(compose config --hash backend | awk '{print $2}')" ]]; then
  backend_changed=0
  echo "backend: образ и конфиг не менялись — подмена не нужна"
fi
if ((${#old_backends[@]} > 0 && backend_changed)); then
  compose up -d --no-deps --no-recreate --scale "backend=$((${#old_backends[@]} + 1))" backend
  new_backend=""
  for cid in $(compose ps -q backend); do
    [[ " ${old_backends[*]} " == *" $cid "* ]] || new_backend="$cid"
  done
  if [[ -z "$new_backend" ]]; then
    echo "Новый контейнер backend не появился — смотрите вывод compose выше." >&2
    exit 1
  fi
  if ! wait_backend_healthy "$new_backend"; then
    echo "Новый backend не поднялся — убираю его, старый продолжает работать." >&2
    docker rm -f "$new_backend" >/dev/null
    exit 1
  fi
  nginx_reload || true
  # gunicorn на SIGTERM перестаёт принимать соединения и даёт текущим запросам
  # до 30 с (graceful_timeout по умолчанию), отсюда -t 35.
  # Пока старый гасится, его IP ещё жив и отвечает refused — nginx сразу
  # уходит на новый. После выхода контейнера адрес пропадает из сети, и
  # connect на него висит до ARP-таймаута (~3 с), поэтому reload сразу.
  docker stop -t 35 "${old_backends[@]}" >/dev/null
  nginx_reload || true
  docker rm "${old_backends[@]}" >/dev/null
  echo "backend: старый контейнер заменён новым ${new_backend:0:12}"
fi

# Остальные сервисы. backend уже на свежем образе с текущим конфигом, и
# compose его не пересоздаёт.
compose up -d --remove-orphans
compose ps

# ─── Ждём готовности Postgres после возможного пересоздания и чиним индексы users ───
for _ in $(seq 1 30); do
  if compose exec -T postgres sh -c 'pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"' >/dev/null 2>&1; then
    break
  fi
  sleep 1
done
echo "postgres: пересобираю индексы таблицы users (REINDEX TABLE users)…"
compose exec -T postgres sh -c '
  psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -c "REINDEX TABLE users;"
'
echo "postgres: REINDEX TABLE users выполнен"

# ─────────────────── проверка, что деплой действительно живой ───────────────────
# `up -d` возвращается сразу после запуска контейнеров: бэкенд в этот момент
# ещё выполняет `alembic upgrade head` и может упасть на старте (битая
# миграция, неполный SMTP при SMTP_REQUIRED=true, недоступный MinIO). Без
# проверки ниже скрипт рапортовал бы об успехе, а CD-джоба светилась зелёным
# над мёртвым сервисом.

backend_cid="$(compose ps -aq backend | head -n1)"
if [[ -z "$backend_cid" ]]; then
  echo "Контейнер backend не создан — смотрите вывод compose ps выше." >&2
  exit 1
fi
wait_backend_healthy "$backend_cid" || exit 1

# Перечитывание конфига nginx — обязательный шаг, а не гигиена. В
# nginx/conf.d/00-upstreams.conf апстрим задан статически (`server backend:8000`),
# поэтому имя контейнера резолвится ОДИН раз при старте процесса и дальше в
# памяти живёт IP. `up -d` пересоздаёт backend (новый образ = новый контейнер),
# Docker выдаёт ему новый адрес в сети, а nginx сам не пересоздаётся, если его
# образ не изменился, — и продолжает стучаться на исчезнувший IP. Наружу это
# 502 на каждом запросе, в логе nginx — "connect() failed (113: Host is
# unreachable) ... upstream: http://172.18.0.x:8000".
#
# Reload (а не restart) — без обрыва соединений: мастер поднимает новых воркеров
# с заново отрезолвленными апстримами. Не выходим по ошибке: если reload не
# удался, ниже это поймает проверка /api/health и завалит деплой с логом nginx.
if nginx_reload; then
  echo "nginx: конфиг перечитан, апстримы отрезолвлены заново"
else
  echo "nginx: reload не удался — проверяю доступность сервиса ниже" >&2
fi

# Здоровый контейнер ещё не значит доступный сервис: наружу слушает только
# nginx, и он может не подняться отдельно (битый шаблон конфига, отсутствующий
# сертификат). Поэтому дополнительно дёргаем /api/health через сам nginx.
domain="$(grep -E '^[[:space:]]*DOMAIN=' "$ENV_FILE" | tail -n1 | cut -d= -f2- || true)"
domain="${domain%$'\r'}"   # файл мог быть сохранён с CRLF
domain="${domain//\"/}"
domain="${domain//\'/}"
domain="${domain// /}"

http_code() {  # печатает HTTP-код ответа или 000, если соединения не было
  local code
  code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 10 "$@" 2>/dev/null || true)"
  echo "${code:-000}"
}

if ! command -v curl >/dev/null 2>&1; then
  echo "curl не найден — проверка через nginx пропущена."
elif [[ -z "$domain" ]]; then
  echo "DOMAIN не найден в $ENV_FILE — проверка через nginx пропущена."
else
  # --resolve прибивает запрос к локальному nginx: проверка не зависит от DNS
  # и от того, куда сейчас смотрит A-запись. -k — сертификат здесь не предмет
  # проверки (истёкший поймает certbot, а не деплой).
  #
  # Ретраи, а не одна попытка: единичный 502 сразу после reload ещё не мёртвый
  # деплой. Бэкенд может упасть и перезапуститься ПОСЛЕ первого успешного
  # healthcheck (crash на старте, чаще всего OOM): wait-цикл выше уже вышел по
  # healthy и не увидит ни рестарта, ни смены статуса, а restart-политика
  # поднимает контейнер заново за десятки секунд (alembic + boot gunicorn).
  # Наружу это выглядит как раз как наблюдавшийся случай: reload прошёл,
  # "upstream ... (111: Connection refused)" от свежего воркера, 502. Окно
  # закрываем ретраями; если за минуту сервис не вернулся — деплой краснеет.
  echo "Проверяем /api/health через nginx (до 60 с с ретраями)…"
  check_deadline=$((SECONDS + 60))
  while :; do
    https_code="$(http_code -k --resolve "${domain}:443:127.0.0.1" "https://${domain}/api/health")"
    if [[ "$https_code" == "200" ]]; then
      echo "nginx: /api/health отвечает 200 по https"
      break
    fi
    # Пока сертификата нет, entrypoint разворачивает http-only конфиг
    # (см. nginx/docker-entrypoint.sh) — на первом деплое это норма.
    plain_code="$(http_code -H "Host: ${domain}" "http://127.0.0.1/api/health")"
    if [[ "$plain_code" == "200" ]]; then
      echo "nginx: /api/health отвечает 200 по http (сертификата ещё нет — ожидаемо до init-letsencrypt.sh)"
      break
    fi
    if ((SECONDS >= check_deadline)); then
      echo "nginx не отдаёт /api/health за 60 с (https=${https_code}, http=${plain_code})." >&2
      # 502 с "connect() failed" в логе nginx почти всегда означает лежащий
      # бэкенд, а не проблему самого nginx. Без его лога и счётчика рестартов
      # причина не видна — дампим оба.
      backend_restarts="$(docker inspect -f '{{.RestartCount}}' "$backend_cid" 2>/dev/null || echo '?')"
      backend_health="$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}n/a{{end}}' "$backend_cid" 2>/dev/null || echo '?')"
      echo "backend: RestartCount=${backend_restarts}, health=${backend_health}. Логи backend и nginx:" >&2
      compose logs --tail=60 backend >&2
      compose logs --tail=40 nginx >&2
      exit 1
    fi
    sleep 5
  done

  # Зелёный HTTPS healthcheck не гарантирует, что сертификат сможет
  # продлиться: ACME http-01 всегда приходит на публичный порт 80. Кладём
  # одноразовый файл в общий webroot certbot и читаем его через домен, чтобы
  # деплой сразу обнаруживал закрытый :80 или сломанное проксирование.
  acme_probe="music-service-deploy-${RANDOM}-$$"
  compose exec -T certbot sh -c '
    mkdir -p /var/www/certbot/.well-known/acme-challenge
    printf "%s" "$1" > "/var/www/certbot/.well-known/acme-challenge/$1"
  ' sh "$acme_probe"
  acme_body="$(curl -fsS --max-time 10 "http://${domain}/.well-known/acme-challenge/${acme_probe}" 2>/dev/null || true)"
  compose exec -T certbot rm -f "/var/www/certbot/.well-known/acme-challenge/${acme_probe}" >/dev/null 2>&1 || true
  if [[ "$acme_body" != "$acme_probe" ]]; then
    echo "ACME http-01 недоступен через http://${domain}:80 — сертификат не сможет продлиться." >&2
    echo "Проверьте HTTP_PORT и проксирование /.well-known/acme-challenge/ на контейнер nginx." >&2
    exit 1
  fi
  echo "ACME http-01 доступен через публичный порт 80"
fi

# ─── Разовый прогрев счётчиков (Этап 1) и pgvector-эмбеддингов (Этап 3–4) ───
# Запускается только если таблицы ещё пусты (не тормозит повторные деплои).
if compose exec -T backend python -c "
from sqlalchemy import text
from app.database import SessionLocal
with SessionLocal() as db:
    n = db.execute(text('SELECT count(*) FROM rec_item_stats')).scalar() or 0
raise SystemExit(0 if n == 0 else 1)
" 2>/dev/null; then
  echo "rec_item_stats пуста — запускаю разовый backfill и прогрев Redis…"
  compose exec -T backend python -m scripts.backfill_rec_stats || echo "WARNING: backfill_rec_stats failed" >&2
fi

if ! compose exec -T backend python -c "
import json
from pathlib import Path
from sqlalchemy import text
from app.cache import redis_client
from app.database import SessionLocal
meta = json.loads(Path('/app/models/two_tower_meta.json').read_text(encoding='utf-8'))
target_ver = str(meta.get('version') or '')
cur_ver = redis_client.get('rec:tt:version')
if isinstance(cur_ver, bytes):
    cur_ver = cur_ver.decode('utf-8', 'ignore')
with SessionLocal() as db:
    n = db.execute(text('SELECT count(*) FROM track_embeddings')).scalar() or 0
raise SystemExit(0 if (n > 0 and cur_ver == target_ver) else 1)
" 2>/dev/null; then
  echo "track_embeddings устарела, пуста или несовместима — пересоздаю и заливаю Two-Tower векторы…"
  compose exec -T postgres sh -c '
    psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -c "
      BEGIN;
      UPDATE pg_class SET relam = 403 WHERE relname = '\''ix_track_embeddings_emb_hnsw'\'';
      DROP TABLE IF EXISTS track_embeddings CASCADE;
      DROP EXTENSION IF EXISTS vector CASCADE;
      CREATE TABLE track_embeddings (
        item_key TEXT PRIMARY KEY,
        emb TEXT NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      COMMIT;
    "
  ' || echo "WARNING: recreate track_embeddings failed" >&2
  compose exec -T backend python -m scripts.load_two_tower_embeddings && compose exec -T backend python -c "
import json
from pathlib import Path
from app.cache import redis_client
meta = json.loads(Path('/app/models/two_tower_meta.json').read_text(encoding='utf-8'))
redis_client.set('rec:tt:version', str(meta.get('version') or ''))
" || echo "WARNING: load_two_tower_embeddings failed" >&2
fi

echo "Deployment completed."
