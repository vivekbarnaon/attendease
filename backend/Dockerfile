# syntax=docker/dockerfile:1

FROM node:22-alpine AS builder

WORKDIR /app

# Install all dependencies (including devDependencies for Prisma & TypeScript build)
COPY package.json package-lock.json ./
RUN npm ci

# Copy Prisma schema & config and generate Prisma Client without baking secrets
COPY tsconfig.json prisma7.config.ts ./
COPY prisma ./prisma
RUN DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/attendease" npx prisma generate

# Copy backend source and compile TypeScript to dist/
COPY src ./src
RUN npm run build

# Strip devDependencies before copying node_modules into the runtime image
RUN npm prune --omit=dev


FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5001

# Run as non-root user for container security
COPY --from=builder --chown=node:node /app/package.json ./
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --from=builder --chown=node:node /app/prisma ./prisma

USER node

EXPOSE 5001

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 5001) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "dist/server.js"]
