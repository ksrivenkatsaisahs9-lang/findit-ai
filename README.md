# FindIt AI — The Lost & Found Detective

**Tagline:** *Lost something? Let AI find it.*

FindIt AI is a role-based Lost & Found platform that matches lost and found reports across descriptions, categories, campus locations, timestamps, and colour similarity — then verifies ownership with isolated private evidence and completes physical recovery via staff custody confirmation and cryptographic one-time collection tokens.

---

## Architecture & Security Model

- **Frontend:** React 19, Vite 6, Tailwind CSS v4, Lucide React
- **Authentication & RBAC:** Server-verified sessions (`api/auth.js`, `api/_lib/auth.js`) supporting Supabase Auth JWT verification or HMAC-SHA256 signed sessions, `student` and `staff` roles, campus isolation, email verification, and password reset.
- **Database & RLS:** Production PostgreSQL schema with Row-Level Security and atomic handover RPC (`supabase/migrations/001_initial_schema.sql`), separating public `reports` from `private_evidence` and storing only salted SHA-256 hashes of `handover_tokens`.
- **Optional AI Adapter:** Server-side `api/ai-match.js` using `OPENAI_API_KEY` (never exposed to `VITE_*` browser bundles) with `AbortController` timeouts and automatic **Rule-based matching** fallback.
- **Isolated Demo Mode:** Clearly marked with a persistent Demo Mode banner using strictly fictional local data (`findit_demo_state_v1`) when Supabase credentials are not configured.

---

## Local Development

```bash
npm install
npm run dev
```

## Testing & Quality Checks

```bash
# Lint
npm run lint

# Unit & integration tests with coverage
npm run test:coverage

# Production build
npm run build

# Playwright E2E + axe accessibility tests
npx playwright install chromium
npm run test:e2e
```

---

## Vercel & Supabase Deployment

1. Create a Supabase project and run [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql).
2. Copy `.env.example` and configure the following environment variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL` (public)
   - `VITE_SUPABASE_ANON_KEY` (public)
   - `SUPABASE_URL` (server-only)
   - `SUPABASE_ANON_KEY` (server-only)
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only — never prefix with `VITE_`)
   - `AUTH_SECRET` (server-only, >= 32 random characters)
   - `OPENAI_API_KEY` (optional, server-only)
3. Deploy with Vercel (`vercel.json` is preconfigured for Vite + `/api/*`).

---

## Documentation

- [`docs/IMPROVEMENT_AUDIT.md`](docs/IMPROVEMENT_AUDIT.md) — Baseline findings, affected files, fixes, and verification status.
- [`docs/EVALUATION_EVIDENCE.md`](docs/EVALUATION_EVIDENCE.md) — Mapping across Code Quality, Security, Efficiency, Testing, Accessibility, and Problem Statement Alignment.
