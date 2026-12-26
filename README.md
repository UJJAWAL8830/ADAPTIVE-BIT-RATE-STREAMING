# Adaptive bitrate streaming workspace

This repository uses npm workspaces. Run npm commands from the repository root.

| Path | Workspace | Purpose |
| --- | --- | --- |
| `apps/web` | `@hls/web` | Next.js frontend (still uses its earlier NextAuth flow) |
| `services/gateway` | `@hls/gateway` | Public API entry point and access-token verification |
| `services/upload` | `@hls/upload` | Multipart upload API and Kafka producer |
| `services/transcode` | `@hls/transcode` | Kafka consumer and transcode service scaffold |
| `services/auth` | `@hls/auth` | Local and Google authentication, JWTs, Redis refresh sessions |
| `packages/shared` | `@hls/shared` | Pino logger and Express response/error helpers |

## Commands

```sh
npm install
npm run check
npm run build
npm run dev:auth
npm run dev:gateway
npm run dev:web
npm run dev:upload
npm run dev:transcode
npm run smoke:auth 
npm run smoke:identity
```

Run each `dev:*` command in a separate terminal. The gateway uses port 8080, auth 4001, upload 3001, transcode health 4000, and Next.js 3000. Each app or service keeps its own ignored `.env` file. The root `package-lock.json` is the single workspace lockfile. Set `LOG_LEVEL` to a Pino level such as `debug`, `info`, `warn`, or `error` to control service logging (default: `info`).

Start local infrastructure with `docker compose up -d postgres redis`. Postgres is mapped to `localhost:5433` because 5432 is already in use on this machine; it creates `auth_db` and `upload_db` on a fresh volume. Redis Stack is mapped to `localhost:6380` because 6379 is already in use; RedisInsight is at `http://localhost:8001`. Apply the auth schema with `npm run db:migrate --workspace @hls/auth` before starting auth. `docker compose --profile app up -d --build` also builds and runs auth, upload, and gateway with an automatic auth migration job. The transcode container has a separate `worker` profile because it requires working Kafka credentials.

See [docs/architecture.md](docs/architecture.md) for the request flow, token lifecycle, and internal gateway key.

The shared HTTP helpers return `success: true` on successful responses and `success: false` with a `message` on failures. Existing upload response fields remain at the top level.

## Current project state

- Google OAuth routes in auth require Google client credentials and a callback URL registered as `http://localhost:8080/auth/google/callback`. Until then they return 503.
- The frontend still uses NextAuth and has not been switched to the new gateway login flow. Do not treat those sessions as auth-service JWTs.
- The `user.created` Kafka event is intentionally deferred. The existing upload/transcode Kafka path remains.
- The transcode worker currently fetches the raw S3 object but has no FFmpeg or HLS output implementation.
- The inactive `Upload` component in the web app calls `/api/upload`, while the upload service currently exposes `/api/initiate`, `/api/presign-part`, and `/api/complete`. That flow still needs to be wired up.
- The services need valid local `.env` files and external AWS, Kafka, and database resources for integration checks.
