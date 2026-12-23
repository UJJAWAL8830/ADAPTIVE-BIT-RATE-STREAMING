# Adaptive bitrate streaming workspace

This repository uses npm workspaces. Run npm commands from the repository root.

| Path | Workspace | Purpose |
| --- | --- | --- |
| `apps/web` | `@hls/web` | Next.js frontend and authentication routes |
| `services/upload` | `@hls/upload` | Multipart upload API and Kafka producer |
| `services/transcode` | `@hls/transcode` | Kafka consumer and transcode service scaffold |
| `services/auth` | `@hls/auth` | Existing package scaffold; no application source yet |
| `packages/shared` | `@hls/shared` | Pino logger and Express response/error helpers |

## Commands

```sh
npm install
npm run check
npm run build
npm run dev:web
npm run dev:upload
npm run dev:transcode
```

Run each `dev:*` command in a separate terminal. The upload API uses port 3001, the transcode health server uses port 4000, and Next.js uses port 3000. Each app or service keeps its own `.env` file. The root `package-lock.json` is the single workspace lockfile. Set `LOG_LEVEL` to a Pino level such as `debug`, `info`, `warn`, or `error` to control service logging (default: `info`).

The shared HTTP helpers return `success: true` on successful responses and `success: false` with a `message` on failures. Existing upload response fields remain at the top level.

## Current project state

- `services/auth` has no server source yet; the Google sign-in route lives in `apps/web`.
- The transcode worker currently fetches the raw S3 object but has no FFmpeg or HLS output implementation.
- The inactive `Upload` component in the web app calls `/api/upload`, while the upload service currently exposes `/api/initiate`, `/api/presign-part`, and `/api/complete`. That flow still needs to be wired up.
- The services need valid local `.env` files and external AWS, Kafka, and database resources for integration checks.
