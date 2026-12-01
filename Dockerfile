FROM node:24-alpine AS build
RUN npm install -g pnpm@11.28.5
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .

ARG PUBLIC_SITE_URL
RUN test -n "$PUBLIC_SITE_URL" || (echo "PUBLIC_SITE_URL build arg is required" >&2; exit 1)
ENV PUBLIC_SITE_URL=$PUBLIC_SITE_URL
ENV PUBLIC_BASE_PATH=/
ENV PUBLIC_SYNC_MODE=local
ENV ASTRO_TELEMETRY_DISABLED=1
ENV DO_NOT_TRACK=1

RUN pnpm build

FROM nginx:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
STOPSIGNAL SIGQUIT
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
