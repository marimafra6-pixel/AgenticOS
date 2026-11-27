# AgenticOS: painel + API + renderizador (Chromium já incluso na imagem do Playwright)
FROM mcr.microsoft.com/playwright:v1.63.0-noble

WORKDIR /app
ENV NODE_ENV=production \
    PORT=4340 \
    DATA_DIR=/data \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

COPY package.json package-lock.json ./
RUN npm ci --include=dev

COPY . .
RUN npm run build

VOLUME ["/data"]
EXPOSE 4340
CMD ["npx", "tsx", "server/index.ts"]
