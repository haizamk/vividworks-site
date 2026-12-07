FROM node:22-bookworm-slim

ARG VIVIDWORKS_GIT_SHA=unknown
ARG VIVIDWORKS_RELEASE_TAG=
LABEL org.opencontainers.image.revision="${VIVIDWORKS_GIT_SHA}"
LABEL vividworks.release.tag="${VIVIDWORKS_RELEASE_TAG}"

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Re-declare Vite ARGs after COPY so build-arg changes invalidate the npm run build layer.
ARG VITE_SITE_URL=https://vividworks.my
ARG VITE_LARAVEL_API_URL=
ARG VITE_CONTACT_EMAIL=
ARG VITE_SAAS_LOGIN_URL=
ARG VITE_SAAS_REGISTER_URL=
ARG VITE_SAAS_EDITOR_URL=
ENV VITE_SITE_URL="${VITE_SITE_URL}" \
    VITE_LARAVEL_API_URL="${VITE_LARAVEL_API_URL}" \
    VITE_CONTACT_EMAIL="${VITE_CONTACT_EMAIL}" \
    VITE_SAAS_LOGIN_URL="${VITE_SAAS_LOGIN_URL}" \
    VITE_SAAS_REGISTER_URL="${VITE_SAAS_REGISTER_URL}" \
    VITE_SAAS_EDITOR_URL="${VITE_SAAS_EDITOR_URL}"
RUN npm run build && npm prune --omit=dev

ENV NODE_ENV=production
ENV PORT=8080

EXPOSE 8080

CMD ["npm", "start"]