# syntax=docker/dockerfile:1

# --- Сборка: TypeScript → dist, затем в node_modules остаются только рабочие зависимости
FROM node:24-bookworm-slim AS build
WORKDIR /app
# Chrome для PDF ставится в финальный образ, здесь не нужен
ENV PUPPETEER_SKIP_DOWNLOAD=true

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

# --- Запуск
FROM node:24-bookworm-slim
ENV NODE_ENV=production \
    PORT=8080 \
    UPLOAD_DIR=/app/upload \
    PUPPETEER_CACHE_DIR=/app/.cache/puppeteer

# Библиотеки и шрифты (с кириллицей) для headless Chrome — им рендерится экспорт сценариев в PDF;
# unzip — puppeteer распаковывает им скачанный Chrome
RUN apt-get update && apt-get install -y --no-install-recommends \
        ca-certificates unzip fonts-dejavu-core fonts-liberation \
        libasound2 libatk-bridge2.0-0 libatk1.0-0 libcairo2 libcups2 libdbus-1-3 libdrm2 libexpat1 libgbm1 \
        libglib2.0-0 libnspr4 libnss3 libpango-1.0-0 libx11-6 libxcb1 libxcomposite1 libxdamage1 libxext6 \
        libxfixes3 libxkbcommon0 libxrandr2 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
RUN mkdir -p upload/avatars upload/attachments .cache && chown -R node:node /app
USER node

COPY --from=build --chown=node:node /app/package.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
# Та версия Chrome, под которую собран установленный puppeteer
RUN npx puppeteer browsers install chrome-headless-shell

EXPOSE 8080
# Миграции применяются при старте (migrationsRun), первый администратор — из ADMIN_EMAIL/ADMIN_PASSWORD
CMD ["node", "dist/main.js"]
