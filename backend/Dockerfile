# TaskFlow Backend Dockerfile
# Multi-stage build

FROM node:18-alpine AS dependencies
WORKDIR /app
COPY package*.json ./
RUN npm install

FROM node:18-alpine AS builder
WORKDIR /app
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .

FROM node:18-alpine
WORKDIR /app
RUN apk add --no-cache wget && mkdir -p uploads
COPY --from=builder /app .
EXPOSE 3000
CMD ["node", "server.js"]