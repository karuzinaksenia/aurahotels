FROM node:22-bookworm-slim
WORKDIR /app
COPY deploy/package.json deploy/package-lock.json .npmrc ./
RUN npm ci --ignore-scripts --omit=dev --no-audit --no-fund && mkdir /data && chown node:node /data
COPY server.js ./
COPY src/features/ src/features/
COPY scripts/ scripts/
COPY stubs/api/ stubs/api/
COPY src/aura-*.json src/aura-sample-rooms.cjs src/
ENV NODE_ENV=production AURA_DATA_DIR=/data PORT=8080
VOLUME ["/data"]
USER node
EXPOSE 8080
CMD ["node", "server.js"]
