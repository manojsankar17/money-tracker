FROM node:20-bookworm-slim AS frontend
WORKDIR /fe
COPY Frontend_App/package*.json ./
RUN npm ci
COPY Frontend_App/ .
RUN npm run build

FROM node:20-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production DB_FILE=/data/tracker.db PORT=3000
COPY Backend_App/package*.json ./
RUN npm ci --omit=dev
COPY Backend_App/ .
COPY --from=frontend /fe/dist ./public
RUN mkdir -p /data && chown -R node:node /data /app
USER node
EXPOSE 3000
CMD ["node", "server.js"]
