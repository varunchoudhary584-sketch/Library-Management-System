# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Contains a full-stack Library Management System.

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
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui

## Artifacts

- **library-app** (`artifacts/library-app/`) — React + Vite frontend, preview path `/`
- **api-server** (`artifacts/api-server/`) — Express 5 API server, preview path `/api`

## Library Management System Features

- **Dashboard** — stats overview (books, members, active loans, overdue), activity feed, popular books
- **Book Catalog** — search, filter by genre/availability, add/edit/delete books
- **Members** — register/manage members, view borrowing history per member
- **Borrowings/Loans** — checkout books, return books, track status
- **Overdue** — dedicated overdue loans view

## Database Schema

- `books` — title, author, isbn, genre, publishedYear, totalCopies, availableCopies, description, coverUrl
- `members` — name, email, phone, membershipNumber, status, joinedAt
- `borrowings` — bookId, memberId, borrowedAt, dueAt, returnedAt, status

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Important Notes

- `lib/api-zod/src/index.ts` only exports from `./generated/api` (not `./generated/types`) to avoid naming conflicts
- `lib/api-spec/orval.config.ts` has `indexFiles: false` and no `schemas` option for the zod target

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
