# Katz MCP server (HTTP) — host trên VPS/Render/Railway/Fly.io
FROM node:22-alpine
WORKDIR /app
COPY . .
ENV HOST=0.0.0.0 PORT=8787 KATZ_PROFILE=marketplace KATZ_TRUST_PROXY=1
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:8787/health || exit 1
CMD ["node", "mcp-http.js"]