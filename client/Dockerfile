# syntax=docker/dockerfile:1

# --- Сборка SPA
FROM node:24-bookworm-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# API — тот же домен, что и сайт: nginx ниже проксирует /api и /upload в контейнер api
ARG VITE_API_URL=/api/v1
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# --- Раздача: статика + прокси к API
FROM nginx:1.27-alpine
# Шаблон: при старте nginx подставит переменные окружения (NGINX_MAX_BODY_SIZE)
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
ENV NGINX_MAX_BODY_SIZE=200m
EXPOSE 80
