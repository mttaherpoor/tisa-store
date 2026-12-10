# syntax=docker/dockerfile:1.7
FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.11.0 --activate
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=tisa-pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --store-dir /pnpm/store --network-concurrency=4 --fetch-retries=5
COPY . .
RUN VITE_STABLE_ENTRY=1 pnpm build

FROM nginx:1.28-alpine
ENV STOREFRONT_SITE_URL=https://tisavista.ir NGINX_ENVSUBST_FILTER=^STOREFRONT_SITE_URL$
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/ /usr/share/nginx/html/static/home/
RUN mv /usr/share/nginx/html/static/home/homepages /usr/share/nginx/html/
EXPOSE 80
