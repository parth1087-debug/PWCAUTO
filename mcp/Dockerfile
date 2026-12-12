# PwC Connected Plant: the web app, the plantdb MCP server and the live-agent relay in one service.
# Build context: repository root.
#   docker build -f mcp/Dockerfile -t pwc-plant .
#   docker run -p 8787:8787 pwc-plant   ->  app at http://localhost:8787/, MCP at /mcp, chat at /api/chat
FROM node:20-alpine AS web
WORKDIR /src/web
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY web/ ./
# cap the build heap: the server has 4 GB and also runs the live app; the build needs about 1 GB with the 3D twins
RUN NODE_OPTIONS=--max-old-space-size=1536 npm run build

FROM node:20-alpine
WORKDIR /app
COPY mcp/package.json mcp/package-lock.json ./mcp/
RUN cd mcp && npm ci --omit=dev && npm cache clean --force
COPY web/package.json ./web/package.json
COPY web/src/shared ./web/src/shared
COPY --from=web /src/web/dist ./web/dist
COPY mcp/server.mjs mcp/agent.mjs mcp/bruce.mjs mcp/store.mjs ./mcp/
RUN mkdir -p /data && chown node:node /data
# keep accounts and saved artefacts when the container is rebuilt (Compose carries this volume over)
VOLUME /data
ENV DATA_DIR=/data
ENV NODE_ENV=production
EXPOSE 8787
USER node
CMD ["node", "mcp/server.mjs", "--http", "8787"]
