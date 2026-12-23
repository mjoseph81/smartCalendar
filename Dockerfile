FROM oven/bun:1.1-alpine AS builder

WORKDIR /app
COPY package.json package-lock.json ./
RUN bun install

COPY . .
RUN bun run build

FROM oven/bun:1.1-alpine AS runner
WORKDIR /app

COPY --from=builder /app/package.json ./
COPY --from=builder /app/server ./server
COPY --from=builder /app/client/dist ./client/dist
COPY --from=builder /app/node_modules ./node_modules

ENV PORT=3001
EXPOSE 3001

CMD ["bun", "run", "server/index.ts"]

