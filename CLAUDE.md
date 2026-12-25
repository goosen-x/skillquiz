# SkillQuiz (skillquiz.ru)

Сайт психологических и развивающих тестов. Next.js 16 (App Router), React 19,
Tailwind 4, pnpm. Обвязка (layout, блог, SEO) взята из PixelTool
(`~/sites/pixeltool`), движок тестов свой.

Node и pnpm на Mac mini: `/opt/homebrew/bin` (добавить в PATH).

## Устройство

- `content/quizzes/<slug>.ts` — один файл на тест, реестр `index.ts`, список слагов `slugs.ts`
- `lib/quiz/` — модель (`types.ts`), шаблоны (`templates.ts`), подсчёт (`engine.ts`), блоки (`blocks.ts`), схемы (`schema.ts`), аудит (`audit.ts`), PDF (`pdf.ts`), кодек ссылки (`codec.ts`), статистика (`stats.ts`)
- `docs/quiz-architecture.md` — виды тестов, блоки, что проверяется
- `components/quiz/` — экран теста (`QuizRunner`), результат (`result/`), каталог
- `_posts/*.md` — статьи блога; абзац `/tests/<slug>` превращается в карточку теста
- `app/tests/[slug]/result/[code]` — результат по ссылке, код = ответы (`lib/quiz/codec.ts`), noindex
- `app/account`, `components/account/`, `lib/account/` — личный кабинет: история тестов и вход по почте

Как добавить тест: `.claude/skills/new-quiz/SKILL.md`.
Для выпуска статьи используй `.agents/skills/write-blog-post/SKILL.md`.

## Личный кабинет

История пройденных тестов лежит в браузере (`lib/account/history.ts`, ключ `sq:history`) и работает без входа.
Хранится только тест, код ответов и дата, итоги считает сервер (`/api/history`, ничего не пишет).

Вход по коду из письма переносит историю на сервер, чтобы видеть её на разных устройствах.
Он включается сам, когда в env сервера заданы `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`
и `ACCOUNT_SECRET` (от 32 символов, `openssl rand -hex 32`). Без них кабинет остаётся в браузере, форма входа не видна.

- Почту не храним, только HMAC с `ACCOUNT_SECRET`. Ключ не терять и не менять: старые кабинеты станет не открыть.
- За сутки уходит не больше `MAILS_PER_DAY` писем (`app/api/account/code/route.ts`). Число держать ниже суточного
  предела ящика, иначе почтовый сервис заблокирует отправку.
- Таблицы `account*` в `lib/db/schema.sql`, срок сеанса 180 дней, кабинет без входа 3 года удаляется.
- Поменялся смысл согласия `app/consent/account`: поднять `CONSENT_VERSION` в `lib/account/types.ts`.
- Просят удалить кабинет письмом: письмо должно прийти с того же адреса. По адресу найти хеш, потом
  `DELETE FROM accounts WHERE email_hash = '…'`, результаты и сеансы уйдут вместе с кабинетом:
  `docker exec -e E='anna@mail.ru' skillquiz node -e 'console.log(require("crypto").createHmac("sha256",process.env.ACCOUNT_SECRET).update("email:"+process.env.E.trim().toLowerCase()).digest("hex"))'`
- `test/account/flow.test.ts` идёт на настоящей базе и запускается только с `TEST_DATABASE_URL`:
  `TEST_DATABASE_URL=postgresql://postgres@localhost:5544/skillquiz_test pnpm vitest run test/account`

## Команды

```bash
pnpm dev                 # нужен .env.local с DATABASE_URL (локальный Postgres, см. ниже)
pnpm typecheck && pnpm lint
pnpm test                # vitest: аудит всех тестов, результаты, PDF
pnpm build               # validate:quizzes, blog:check, next build
pnpm test:e2e            # Playwright на системном Chrome, поднимает next start на :3200
E2E_BASE_URL=https://skillquiz.ru pnpm test:e2e   # e2e по проду (результаты в БД не пишутся: webdriver)
```

Локальный Postgres: `~/.local/pgsql/bin`, данные `~/work/skillquiz-pg`, порт 5544:
`pg_ctl -D ~/work/skillquiz-pg -o "-p 5544 -k /tmp" start`, `.env.local`:
`DATABASE_URL=postgresql://postgres@localhost:5544/skillquiz`.

Скриншоты e2e: `~/work/skillquiz-shots/`.

## Сервер

`ssh goosen` (root@91.197.99.37). Другие сайты и контейнеры не трогать.

- `skillquiz` — приложение, `127.0.0.1:3020 → 3000`, сеть `skillquiz-net`
- `skillquiz-preview` — превью ветки `dev`, `127.0.0.1:3022 → 3000`, та же сеть
- `skillquiz-db` — Postgres 16, сеть `skillquiz-net`, порт наружу не опубликован, том `skillquiz-db-data`
- `/opt/skillquiz/.env.production` — пароль БД и DATABASE_URL, только на сервере, в git нет
- `/opt/skillquiz/.env.preview` — то же для превью: своя база, без ключей заявок и Telegram
- nginx: `/etc/nginx/sites-available/skillquiz.conf` (копия в `deploy/nginx-skillquiz.conf`), SSL certbot, www → 301 на без www

```bash
docker ps --filter name=skillquiz
docker logs skillquiz --tail 50
curl -s http://127.0.0.1:3020/api/health
```

## Деплой

Выкладывает только GitHub Actions (`.github/workflows/deploy.yml`), руками на сервер не деплоим.

| Ветка | Адрес | Контейнер | Env на сервере | База |
|---|---|---|---|---|
| `dev` | https://preview.skillquiz.ru | `skillquiz-preview`, 3022 | `/opt/skillquiz/.env.preview` | `skillquiz_preview` |
| `main` | https://skillquiz.ru | `skillquiz`, 3020 | `/opt/skillquiz/.env.production` | `skillquiz` |

1. Работа идёт в ветке от `dev`, PR в `dev`. После слияния она на превью.
2. Релиз: проверить превью, затем PR `dev` → `main` и слить. Отдельного согласия владельца не нужно (решение от 24.12.2026).

Порядок в обоих случаях: типы, линтер, юнит-тесты, проверка тестов → образ в ghcr.io →
`scripts/deploy-container.sh` поднимает рядом кандидата и переключает сайт, если тот здоров →
`scripts/check-environment.mjs` проверяет сайт снаружи. Не поднялась новая версия: возвращается старая.

Превью закрыто от поиска (заголовок и robots.txt в `deploy/nginx-skillquiz-preview.conf`), Метрики на нём нет.
Заявки с превью ложатся в его базу и в Telegram не уходят.

Откат: вернуть коммит через `git revert` и слить. На сервере лежат 5 последних образов каждого окружения.
`scripts/deploy.sh` остался от прежней схемы, им не пользуемся.

## Аналитика

Метрика 114488428, цели: `test_start`, `test_complete`, `pdf_download`, `share`
(`lib/analytics/goals.ts`). Реклама РСЯ: сайта пока нет
в кабинете, `YANDEX_AD_BLOCK_ID` в `lib/site.ts` пустой. Когда блок появится,
вписать его и собрать с `NEXT_PUBLIC_ADS=on`. Места видны в dev и при
`NEXT_PUBLIC_ADS=preview`.
