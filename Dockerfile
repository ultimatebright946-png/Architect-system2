FROM node:22-slim
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY . .
RUN mkdir -p auth store && chown -R node:node auth store
USER node
ENV DB_FILE=/app/store/db.json
EXPOSE 3000
CMD ["node","src/index.js"]
