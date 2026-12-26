# Auth and gateway architecture

```mermaid
flowchart LR
    Browser[Browser / web app] -->|HTTP + cookies| Gateway[API gateway :8080]
    Gateway -->|/auth + internal key| Auth[Auth service :4001]
    Gateway -->|/api + verified userId + internal key| Upload[Upload service :3001]
    Auth -->|users and accounts| AuthDB[(auth_db)]
    Auth -->|refresh token records and OAuth state| Redis[(Redis Stack)]
    Upload -->|multipart upload| S3[(S3)]
    Upload -. existing event path .-> Kafka[(Kafka)]
    Kafka -. existing consumer .-> Transcode[Transcode worker]
    Upload -. database reserved; persistence not wired .-> UploadDB[(upload_db)]
```

Each service owns its own data. Auth creates the canonical `users.id` UUID in `auth_db`. Upload receives that UUID only after the gateway verifies an access JWT. It does not read auth's tables. The existing upload flow still needs its own database persistence work. Transcoding still needs actual FFmpeg/HLS output. User creation events and notification/email work are not part of this phase.

## Why Redis is here

Think of an **access JWT** as a 15-minute visitor pass. A guard can check its signature without phoning the front desk. A **refresh JWT** is a 7-day claim ticket. Redis is the front desk ledger: each ticket ID has a key like `refresh:<userId>:<tokenId>`, containing a hash of the ticket and a seven-day expiry. Refresh atomically removes the old ledger entry and writes a new one. Logout removes the active entry, so that refresh token cannot be used again. An already issued access JWT remains valid until its 15-minute expiry; instant logout revocation applies to refresh, not to access tokens.

Redis also holds one-time Google OAuth state for ten minutes. A matching HttpOnly browser cookie binds that state to the browser that started the Google redirect.

## Request and response lifecycle

```mermaid
sequenceDiagram
    participant B as Browser
    participant G as Gateway
    participant A as Auth service
    participant P as auth_db
    participant R as Redis
    participant U as Upload service
    B->>G: POST /auth/register (email, name, password)
    G->>A: Forward request + X-Internal-Key
    A->>P: Insert user with bcrypt password hash
    A->>R: Store hashed refresh ticket by userId and tokenId
    A-->>B: 201 + user + HttpOnly access and refresh cookies
    B->>G: POST /api/initiate + access cookie
    G->>G: Verify JWT signature, expiry, issuer, audience, type
    G->>U: Forward request + X-Internal-Key + X-User-Id
    U-->>B: 200 with upload identifiers, or error response
    B->>G: POST /auth/refresh + refresh cookie
    G->>A: Forward request + X-Internal-Key
    A->>R: Verify hash and atomically remove old ticket
    A->>R: Store new ticket
    A-->>B: 200 + rotated HttpOnly cookies
```

The gateway strips any client-supplied `X-Internal-Key`, `X-User-Id`, and `X-User-Email` headers. It adds its configured internal key on service requests. For protected upload routes it also adds identity from a verified access token. Services compare the internal key before trusting those headers. **The key identifies the gateway, not the user.** Keep it out of browser code, use a private service network, and use TLS between services in production. A single shared static key is a local starting point; asymmetric JWT verification or service identity can replace it later.

The gateway forwards `/auth/*` to auth and `/api/*` to upload. A missing or expired access token gets `401` at the gateway before upload is called. A valid token proceeds to upload, which can return its own validation error (for example `400`) or success response. Auth validates the `Origin` on state-changing browser requests; cookie settings use `SameSite=Lax` for local HTTP and `Secure`/`SameSite=None` when `COOKIE_SECURE=true` for a cross-site production frontend. The Google state cookie stays `SameSite=Lax` so a top-level Google callback can include it.

## Identity and account linking

- Local signup creates a user with a bcrypt hash. Google-only signup creates a user with `password_hash = NULL` and a linked `accounts` row.
- A returning linked Google account resolves to the same `users.id`.
- If Google returns an email already used by a local user, auth does **not** silently join the accounts. The user signs in locally, then opens `GET /auth/google/link` to prove control of both accounts. A Google-first user can set a local password with `POST /auth/password` while signed in.
- Google routes are disabled until `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and the callback URL are configured. The callback URL must point through the gateway.

## Local setup

`docker-compose.yml` lives at the monorepo root so all services share one local network. The auth Dockerfile lives in `services/auth/Dockerfile`; upload, gateway, and transcode each have their own Dockerfile. Compose's `app` profile runs a migration job before auth. A fresh Postgres volume runs the init script that creates `upload_db` alongside `auth_db`. The init script does not run again on an existing volume.

From pgAdmin on the host, connect to `127.0.0.1:5433` with user `postgres`, password `password`, then select `auth_db` or `upload_db`. From the host, Redis is at `localhost:6380`. RedisInsight is at `http://localhost:8001`; from its container, the Redis server listens on port 6379.
