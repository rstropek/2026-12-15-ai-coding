FROM node:26-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 BUILD_STANDALONE=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:26-alpine
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
# The pipeline polls /version.txt to see when the new container has taken over.
ARG GIT_SHA=local
RUN mkdir -p public && echo "$GIT_SHA" > public/version.txt
USER node
EXPOSE 3000
CMD ["node", "server.js"]
