# GOSME platform staff SPA — static nginx + /api proxy to production Laravel API.
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY platform-staff/package.json platform-staff/package-lock.json ./
RUN npm ci
COPY platform-staff/ ./
ARG VITE_PLATFORM_STAFF_API_URL=/api/platform/placeholder
ENV VITE_PLATFORM_STAFF_API_URL=$VITE_PLATFORM_STAFF_API_URL
RUN npx vite build

FROM nginx:1.27-alpine
COPY docs/infrastructure/platform-staff-spa/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=5s --timeout=3s --start-period=2s --retries=3 CMD wget -qO- http://127.0.0.1:8080/ >/dev/null || exit 1