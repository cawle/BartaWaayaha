# BartaWaayaha

Multilingual Digital Magazine & Visual Content Management Platform built with Next.js App Router, Tailwind CSS, Drizzle ORM, Cloudflare Workers (`@opennextjs/cloudflare`), Cloudflare D1, and Cloudflare R2.

## Supported Languages
- Somali (`/so`, LTR)
- English (`/en`, LTR)
- Arabic (`/ar`, RTL)

## Tech Stack
- **Frontend**: Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, shadcn/ui, Lucide React, Motion
- **Backend & Storage**: Cloudflare Workers, Cloudflare D1 (SQLite), Cloudflare R2 (media object storage), Drizzle ORM, Zod
- **Deployment Adapter**: `@opennextjs/cloudflare` + Wrangler CLI

## Local Development

1. Copy `.env.example` to `.env.local` (and `.dev.vars` for Cloudflare Workers local runtime):
   ```bash
   cp .env.example .env.local
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Apply local D1 database migrations:
   ```bash
   npm run db:migrate:local
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```

## Useful Scripts
- `npm run dev` — Start Next.js dev server with OpenNext Cloudflare local bindings
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run lint` — Run ESLint
- `npm run build` — Build Next.js production bundle
- `npm run cf:build` — Build Cloudflare Workers bundle with `@opennextjs/cloudflare`
- `npm run db:generate` — Generate Drizzle SQL migrations from `src/db/schema.ts`
- `npm run db:migrate:local` — Apply migrations to local Wrangler D1 state
- `npm run cf-typegen` — Regenerate `worker-configuration.d.ts` from `wrangler.jsonc`

> **Windows Note**: `@opennextjs/cloudflare` officially recommends WSL (Ubuntu) if native Windows path/shell steps fail during `opennextjs-cloudflare build`.
