# Сайт собирает GitHub Actions (.github/workflows/deploy.yml), сюда попадает только готовое.
# Руками: pnpm build && docker build .
FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
# Сначала то, что меняется редко
COPY public ./public
# Читаются с диска во время работы: статьи блога и схема БД
COPY _posts ./_posts
COPY lib/db/schema.sql ./lib/db/schema.sql
COPY --chown=node:node .next/standalone ./
COPY --chown=node:node .next/static ./.next/static
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
	CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
