# static files are the same on every CPU: build them natively, only nginx is per-platform
FROM --platform=$BUILDPLATFORM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# optional: the public site address (canonical links) and a running API to prerender pages with data
ARG VITE_SITE_URL
ARG PRERENDER_API_URL
ENV VITE_SITE_URL=$VITE_SITE_URL PRERENDER_API_URL=$PRERENDER_API_URL
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
