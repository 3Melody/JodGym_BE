# JodGym Backend (`JodGym_BE`)

High-performance offline-first sync & authentication backend for **JodGym (จดยิม)** built with **Bun + Hono + Drizzle ORM + PostgreSQL 17**.

## Quick Start

```bash
cp .env.example .env
bun install

# Start local PostgreSQL 17 via Docker
bun run db:up

# Run idempotent SQL migrations & seed 34 bilingual gym exercises
bun run db:migrate
bun run db:seed

# Start dev server on http://localhost:8787
bun run dev
```

## Verification

```bash
bun run typecheck
bun test
```
