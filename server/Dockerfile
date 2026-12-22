FROM node:24-slim AS base

ENV NODE_ENV=production \
    PORT=8080 \
    HOST=0.0.0.0 \
    NODE_OPTIONS="--max-old-space-size=320" \
    DISABLE_LOCAL_SNAPSHOTS=true \
    PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 python3-pil ffmpeg fonts-dejavu-core fonts-noto-core espeak-ng \
    && rm -rf /var/lib/apt/lists/*
COPY python/whiteboard_renderer.py ./python/
COPY src ./src

EXPOSE 8080

CMD ["node", "src/server.js"]
