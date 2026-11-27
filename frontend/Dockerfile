# Local development container; Render production uses a Static Site build.
FROM node:22-alpine
WORKDIR /app
COPY package*.json .npmrc ./
RUN npm ci
COPY . .
ENV HOST=0.0.0.0
EXPOSE 3000
CMD ["npm", "start"]
