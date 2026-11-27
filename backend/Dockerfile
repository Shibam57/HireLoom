FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY --chown=node:node . .
ENV NODE_ENV=production
USER node
EXPOSE 5000
CMD ["node", "src/server.js"]
