# Build and run stage (simpler approach)
FROM node:18-alpine

# Install OpenSSL for Prisma
RUN apk add --no-cache openssl openssl-dev

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci

# Copy source
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Build with dummy env vars (required at build time)
ENV NEXT_TELEMETRY_DISABLED=1
ENV DATABASE_URL="mysql://dummy:dummy@localhost:3306/beam"
ENV NEXTAUTH_SECRET="build-time-secret"
ENV AUTH_PROVIDER="credentials"
RUN npm run build

# Runtime env vars (overridden by docker-compose)
ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

# Copy entrypoint script
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

CMD ["/docker-entrypoint.sh"]
