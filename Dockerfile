# Stage 1: build the SPA
FROM node:26.15.1-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS builder
WORKDIR /app
COPY package*.json .npmrc ./
COPY app/package*.json ./app/
RUN npm install --global --ignore-scripts npm@11.20.0 && npm ci --ignore-scripts
COPY . .
RUN npm run build

# Stage 2: nginx serving the SPA + reverse-proxying /proxy-api to the proxy sidecar
FROM nginx:alpine@sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8
COPY --from=builder /app/dist/app /usr/share/nginx/html
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 8080
