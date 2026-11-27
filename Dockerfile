# ==========================================
# Multi-stage Dockerfile for Shuttler Booking
# Optimized for Linux VPS with persistent data
# ==========================================

# Stage 1: Build React Frontend
FROM node:20-alpine AS client-build
WORKDIR /app

COPY client/package.json client/package-lock.json* ./client/
WORKDIR /app/client
RUN npm ci

COPY client/ .
ARG VITE_SERVER_URL
ARG VITE_SITE_URL
ENV VITE_SERVER_URL=$VITE_SERVER_URL
ENV VITE_SITE_URL=$VITE_SITE_URL
RUN npm run build

# Stage 2: Production Server
FROM node:20-alpine AS server
WORKDIR /app

# Install curl for healthcheck validation
RUN apk add --no-cache curl

COPY server/package.json server/package-lock.json* ./server/
WORKDIR /app/server

# Install production dependencies with native platform bindings for sharp
RUN npm install --omit=dev

# Copy built frontend assets
WORKDIR /app
COPY --from=client-build /app/client/dist ./client/dist

# Copy backend source code, seed data and images
COPY server/ ./server/

# Production environment variables
ENV NODE_ENV=production
ENV PORT=3000
ENV DATA_DIR=/data
ENV IMAGES_DIR=/data/images

# Pre-create data directories structure
RUN mkdir -p /data/images/countries /data/images/cities /data/images/shuttles

WORKDIR /app/server
EXPOSE 3000

# Docker healthcheck
HEALTHCHECK --interval=20s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1

CMD ["node", "src/index.js"]
