# Build Stage
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY packages/shared/package*.json ./packages/shared/
COPY packages/frontend/package*.json ./packages/frontend/

# Install dependencies
RUN npm ci

# Build shared package
WORKDIR /app/packages/shared
COPY packages/shared/tsconfig.json ./
COPY packages/shared/src ./src
RUN npm run build

# Build frontend
WORKDIR /app/packages/frontend
COPY packages/frontend/tsconfig.json ./tsconfig.json
COPY packages/frontend/tsconfig.node.json ./tsconfig.node.json
COPY packages/frontend/vite.config.ts ./vite.config.ts
COPY packages/frontend/tailwind.config.js ./tailwind.config.js
COPY packages/frontend/postcss.config.js ./postcss.config.js
COPY packages/frontend/index.html ./index.html
COPY packages/frontend/src ./src
COPY packages/shared/dist ../shared/dist

# Build arguments for environment variables
ARG VITE_API_URL
ARG VITE_SOCKET_URL
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_SOCKET_URL=$VITE_SOCKET_URL

# Build the application
RUN npm run build

# Production Stage
FROM nginx:alpine AS production

# Copy built files
COPY --from=builder /app/packages/frontend/dist /usr/share/nginx/html

# Copy nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Create non-root user
RUN addgroup -g 1001 -S nginx
RUN adduser -S nginx -u 1001 -G nginx

# Change ownership of nginx directories
RUN chown -R nginx:nginx /usr/share/nginx/html
RUN chown -R nginx:nginx /var/cache/nginx
RUN chown -R nginx:nginx /var/log/nginx
RUN chown -R nginx:nginx /etc/nginx/conf.d
RUN touch /var/run/nginx.pid
RUN chown -R nginx:nginx /var/run/nginx.pid

# Switch to non-root user
USER nginx

# Expose port
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost/ || exit 1

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
