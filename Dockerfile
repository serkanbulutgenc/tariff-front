FROM node:24-slim AS base
WORKDIR /app

FROM base AS build
# Keep in step with "packageManager" in package.json.
RUN npm install -g pnpm@12.18.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM base AS production
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
# Nitro's output is self-contained: no node_modules needed at runtime.
COPY --from=build /app/.output ./.output
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
