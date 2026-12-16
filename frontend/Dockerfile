# syntax=docker/dockerfile:1
# Build stage
FROM node:20-alpine AS build

WORKDIR /app

RUN apk add --no-cache git openssh-client

# Install dependencies; the private shared kit is fetched with the BuildKit secret kit_deploy_key.
COPY package*.json .npmrc ./
RUN --mount=type=secret,id=kit_deploy_key,required=true \
    echo 'github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl' > /tmp/github_known_hosts && \
    GIT_SSH_COMMAND="ssh -i /run/secrets/kit_deploy_key -o IdentitiesOnly=yes -o UserKnownHostsFile=/tmp/github_known_hosts" \
    GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=url.ssh://git@github.com/nayanjaiswal1/kit.insteadOf \
    GIT_CONFIG_VALUE_0=https://github.com/nayanjaiswal1/kit \
    npm ci

# Copy source code and build
COPY . .
RUN npm run build

# Production stage with Nginx
FROM nginx:alpine

# Copy built assets from build stage
COPY --from=build /app/dist /usr/share/nginx/html

# Copy nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
