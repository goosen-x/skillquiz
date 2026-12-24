#!/bin/sh
# Выкладка образа SkillQuiz на goosen. Запускает GitHub Actions по SSH.
#   production: main → skillquiz          127.0.0.1:3020 → skillquiz.ru
#   preview:    dev  → skillquiz-preview  127.0.0.1:3022 → preview.skillquiz.ru
# Сначала рядом поднимается кандидат. Сайт переключается, только если тот прошёл проверку.
set -eu

case "$DEPLOY_ENV:$TAG" in
  preview:preview-*) name=skillquiz-preview; port=3022; candidate_port=3023; env_file=/opt/skillquiz/.env.preview ;;
  production:[0-9a-f]*) name=skillquiz; port=3020; candidate_port=3021; env_file=/opt/skillquiz/.env.production ;;
  *) echo "Неизвестное окружение или тег образа" >&2; exit 1 ;;
esac
candidate="$name-candidate"
previous="$name-previous"
test "$IMAGE" = ghcr.io/goosen-x/skillquiz
printf '%s\n' "${TAG#preview-}" | grep -Eq '^[0-9a-f]{40}$'

# Вход в реестр только на время выкладки, общий конфиг Docker не меняем
DOCKER_CONFIG=$(mktemp -d)
export DOCKER_CONFIG
trap 'rm -rf "$DOCKER_CONFIG"' EXIT
printf '%s' "$GHCR_TOKEN" | docker login ghcr.io -u "$GHCR_USER" --password-stdin >/dev/null 2>&1
unset GHCR_TOKEN
docker pull -q "$IMAGE:$TAG"

start() { # имя порт
  docker run -d --name "$1" --restart unless-stopped \
    --network skillquiz-net --env-file "$env_file" -e RELEASE_TAG="$TAG" \
    -p "127.0.0.1:$2:3000" --memory 512m "$IMAGE:$TAG" >/dev/null || return 1
  # Общая база заявок студии (LEADS_DATABASE_URL) живёт в сети PixelTool. Превью её не видит
  if [ "$DEPLOY_ENV" = production ]; then
    docker network connect pixeltool-net "$1" || echo "Нет сети pixeltool-net: заявки лягут в базу SkillQuiz"
  fi
}
healthy() { # порт
  for _ in $(seq 1 45); do
    if curl -fsS "http://127.0.0.1:$1/api/health" 2>/dev/null | grep -q "\"release\":\"$TAG\""; then return 0; fi
    sleep 2
  done
  return 1
}
fail() {
  echo "Кандидат не прошёл проверку: $1. Сайт работает на старой версии" >&2
  docker logs --tail 40 "$candidate" || true
  docker rm -f "$candidate" >/dev/null 2>&1 || true
  exit 1
}

docker rm -f "$candidate" >/dev/null 2>&1 || true
start "$candidate" "$candidate_port" || fail "контейнер не запустился"
healthy "$candidate_port" || fail /api/health
for path in / /tests /tests/stress-level /blog /sitemap.xml; do
  code=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$candidate_port$path" || true)
  [ "$code" = 200 ] || fail "$path → $code"
done
docker rm -f "$candidate" >/dev/null

# Переключение. Старый контейнер остаётся до проверки нового, чтобы было куда вернуться
docker rm -f "$previous" >/dev/null 2>&1 || true
old=
if docker inspect "$name" >/dev/null 2>&1; then
  old=1
  docker stop "$name" >/dev/null
  docker rename "$name" "$previous"
fi
if ! { start "$name" "$port" && healthy "$port"; }; then
  echo "Новая версия не поднялась" >&2
  docker logs --tail 40 "$name" || true
  docker rm -f "$name" >/dev/null 2>&1 || true
  if [ -n "$old" ]; then
    docker rename "$previous" "$name"
    docker start "$name" >/dev/null
    echo "Вернул старую версию" >&2
  fi
  exit 1
fi
docker rm -f "$previous" >/dev/null 2>&1 || true

# Оставляем 5 последних образов этого окружения, второе не трогаем
docker images "$IMAGE" --format '{{.Tag}}' |
  if [ "$DEPLOY_ENV" = preview ]; then grep '^preview-' || true; else grep -v '^preview-' || true; fi |
  tail -n +6 | xargs -r -I{} docker rmi "$IMAGE:{}" >/dev/null 2>&1 || true
echo "$name работает на $TAG"
