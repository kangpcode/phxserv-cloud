FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json tsconfig.json ./
RUN npm install
COPY src ./src
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8888
COPY package.json ./
COPY --from=builder /app/dist ./dist
RUN mkdir -p /app/data /app/sandbox
EXPOSE 8888
CMD ["node", "dist/server.js"]
