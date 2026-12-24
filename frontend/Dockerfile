# syntax=docker/dockerfile:1.7
FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.11.0 --activate
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=tisa-pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --store-dir /pnpm/store --network-concurrency=4 --fetch-retries=5
COPY . .
ARG STOREFRONT_SITE_URL=https://storefront-origin.invalid
RUN STOREFRONT_SITE_URL="$STOREFRONT_SITE_URL" VITE_STABLE_ENTRY=1 pnpm build

# One-shot publisher. Retain old hashed assets for clients and rollback.
FROM node:22-bookworm-slim AS assets
COPY --from=build /app/dist/ /release/
RUN if grep -R -F "storefront-origin.invalid" /release; then echo "Set STOREFRONT_SITE_URL to the production origin" >&2; exit 1; fi
COPY publish-assets.sh /usr/local/bin/publish-assets
CMD ["sh", "/usr/local/bin/publish-assets"]
