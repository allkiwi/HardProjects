# Foresight

A proactive project intelligence platform that monitors team correspondence, flags risks early using AI (Claude), and runs Monte Carlo simulations on project outcomes — so teams catch delays before they happen.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/foresight run dev` — run the frontend (port 25577)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `ANTHROPIC_API_KEY` — Claude API key for AI analysis and simulation

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind + shadcn/ui + wouter
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- AI: Anthropic Claude (claude-sonnet-4-6) via direct SDK
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/db/src/schema/` — Drizzle table definitions (projects, members, tasks, risks, correspondence)
- `artifacts/api-server/src/routes/` — Express route handlers (projects, members, tasks, risks, correspondence, ai)
- `artifacts/foresight/src/pages/` — React pages (portfolio, project-dashboard, tasks, risks, correspondence, simulation, team)
- `artifacts/foresight/src/components/layout/` — Sidebar and app layout

## Architecture decisions

- Contract-first: OpenAPI spec gates codegen which gates frontend — no hand-written types
- AI routes live in `artifacts/api-server/src/routes/ai.ts` — uses Anthropic SDK directly with `ANTHROPIC_API_KEY`
- Health score computed at runtime in the dashboard endpoint (not stored), based on blocked tasks and open risks
- Correspondence entries track `ai_analyzed` flag so repeated analysis only scans new entries
- All project sub-routes use `mergeParams: true` so nested routers can access `projectId`

## Product

- **Portfolio overview** — all projects with health scores and status at a glance
- **Project dashboard** — health gauge, task/risk stats, recent activity feed
- **Task board** — create/update/delete tasks, assign to team members, track status and priority
- **Risk register** — manual risk entry + AI-powered risk detection from correspondence
- **Correspondence log** — record emails, Slack messages, meeting notes, blocker reports
- **Outcome simulation** — Claude runs Monte Carlo analysis and returns P50/P75/P90 delivery dates
- **Team management** — add/remove project members

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml`
- Always run `pnpm --filter @workspace/db run push` after changing schema files
- The AI analyze endpoint only processes entries where `ai_analyzed = false` — safe to call repeatedly
- Nested routers require `mergeParams: true` to inherit path params from the parent router
