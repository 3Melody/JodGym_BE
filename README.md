# JodGym Backend (`JodGym_BE`)

Production-grade offline-first sync & authentication API server for **JodGym (จดยิม)** built with **Bun + Hono + Drizzle ORM + PostgreSQL 17**.

## Features
- **Vendor-Agnostic Auth**: Native `Bun.password` (**Argon2id**), stateless HS256 Access JWT (`jose`, 15m), rotating SHA-256 Refresh Tokens, plus **Google OAuth & Sign in with Apple** ID Token verification (App Store Guideline 4.8).
- **App Store Account Deletion**: `DELETE /api/v1/users/me` cascades deletion atomically across all user data (App Store Guideline 5.1.1(v)).
- **Single-Roundtrip Atomic LWW Sync**:
  - `POST /api/v1/sync/push`: Topological Foreign-Key batch upserts (`profiles -> exercises & food_items -> workout_sessions -> workout_sets & food_logs`) with database-enforced Last-Write-Wins (`updated_at`) trigger protection.
  - `GET /api/v1/sync/pull?after_seq=<cursor>`: `REPEATABLE READ` point-in-time snapshot delta pull using global monotonic `sync_seq` (zero missed offline mutations + soft-delete tombstone sync).
- **34 Bilingual System Exercises**: Canonical Push / Pull / Legs / Core catalog with deterministic RFC-4122 UUIDs matching `JodGym_FE` offline bootstrap.

## Quick Start (With PostgreSQL via Docker)

```bash
cp .env.example .env
bun install

# 1. Start PostgreSQL 17
bun run db:up

# 2. Apply idempotent SQL migrations & seed 34 gym exercises
bun run db:migrate
bun run db:seed

# 3. Start Hono API server on http://localhost:8787
bun run dev
```

*(Tip: To run without Docker for quick local API testing, set `USE_IN_MEMORY_DB=true bun run dev`)*

## Verification

```bash
bun run typecheck
bun test
```
