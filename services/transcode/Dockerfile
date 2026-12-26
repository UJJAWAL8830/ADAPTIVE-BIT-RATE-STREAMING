FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY . .
RUN npm ci --workspace @hls/transcode --workspace @hls/shared --include-workspace-root
RUN npm run build --workspace @hls/transcode

FROM node:22-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/package.json /app/package-lock.json ./
COPY --from=build /app/apps/web/package.json apps/web/package.json
COPY --from=build /app/packages/shared/package.json packages/shared/package.json
COPY --from=build /app/services/auth/package.json services/auth/package.json
COPY --from=build /app/services/gateway/package.json services/gateway/package.json
COPY --from=build /app/services/upload/package.json services/upload/package.json
COPY --from=build /app/services/transcode/package.json services/transcode/package.json
RUN npm ci --omit=dev --workspace @hls/transcode --workspace @hls/shared --include-workspace-root
COPY --from=build /app/packages/shared/ packages/shared/
COPY --from=build /app/services/transcode/dist/ services/transcode/dist/
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s CMD node -e "fetch('http://127.0.0.1:4000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "services/transcode/dist/index.js"]
