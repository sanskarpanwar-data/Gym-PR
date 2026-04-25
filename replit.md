# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Artifacts

- `artifacts/api-server` — Express 5 + Drizzle API on port 8080. Routes for muscles, exercises, prs, and summary. Lazily seeds initial exercises and PRs on first request.
- `artifacts/gym-prs` — React + Vite frontend ("IRONPR") on port 23284. Pages: Home (interactive front/back body diagram + recent PRs), MuscleDetail, Exercises, LogPr, History. Uses wouter for routing, tanstack-query for data, generated client from `@workspace/api-client-react`.

## Gym PR Tracker Notes

- Muscle IDs: chest, shoulders, biceps, forearms, abs, obliques, quads, calves, traps, lats, triceps, glutes, hamstrings, lower_back
- wouter v3 Link API: pass `className` directly on `<Link>`; do NOT nest `<a>` inside `<Link>` (causes hydration error from nested anchors)
- Avoid using component names that shadow browser globals (e.g. `History`, `Location`); always import explicitly from `lucide-react` to prevent "Illegal constructor" runtime errors
