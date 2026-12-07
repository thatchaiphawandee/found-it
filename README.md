# FOUND IT

Lost something? Let's bring it home. A lost and found platform for one school.

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage, RLS) · Vercel

**Status:** complete. Thai UI, report with photo, browse/filter, smart matching, ownership claims with
secret-question check and attempt limits, finder approval and return confirmation, My items, My claims,
notifications, profile, admin dashboard.
Explanations in Thai: [`docs/day1-explained-th.md`](docs/day1-explained-th.md), [`docs/day2-explained-th.md`](docs/day2-explained-th.md),
[`docs/day3-and-final-th.md`](docs/day3-and-final-th.md) (architecture, security, deployment, testing checklist, interview prep).

## Run it locally

1. **Create a Supabase project** at supabase.com (free tier is fine).
2. **Create the database:** Supabase → SQL Editor → paste and Run each file in `supabase/migrations/`, in order (0001, 0002, 0003).
3. **Auth settings:** Authentication → URL Configuration
   - Site URL: `http://localhost:3000`
   - Redirect URLs: add `http://localhost:3000/auth/callback`
   - (Optional, for quick testing) Authentication → Sign In / Providers → Email → turn off "Confirm email".
4. **Environment:** copy `.env.example` to `.env.local` and fill in the URL and publishable key from Project Settings → API Keys.
5. `npm install` then `npm run dev` and open http://localhost:3000.

### Make yourself admin
Register in the app, then in the SQL Editor:
```sql
update public.profiles set role = 'admin' where email = 'you@yourschool.ac.th';
```

### Limit sign-ups to the school email domain
```sql
update public.app_settings set allowed_email_domain = 'yourschool.ac.th';  -- null = anyone
```

## Deploy to Vercel

1. Push to GitHub (`.env.local` is git-ignored; check `git status` before pushing).
2. vercel.com → Add New → Project → import the repo (Next.js is detected).
3. Add the three variables from `.env.example`; set `NEXT_PUBLIC_SITE_URL` to `https://<project>.vercel.app`.
4. Deploy, then in Supabase → Authentication → URL Configuration set Site URL to the Vercel URL and add
   `https://<project>.vercel.app/auth/callback` to Redirect URLs.
5. Delete test reports in Admin → รายงาน before real use.

## Tests

- `npm test`: matching algorithm, input validation and image checks (Node's built-in test runner, Node 22.18+).
- `supabase/tests/run.sh`: runs the migrations, RLS security tests, claim workflow tests and admin tests on a local PostgreSQL 16
  (expects a server on `/tmp:5499`; set `PGHOST`/`PGPORT` to change). It stubs Supabase's auth and
  storage schemas, so it never touches your real project.

## Structure

```
src/
  app/                 pages (routes) and server actions
  components/          layout/, items/, forms/
  lib/                 supabase/ (client), auth.ts, items.ts (queries), validation.ts, constants.ts
  types/database.ts    TypeScript types matching the schema
  proxy.ts             refreshes the Supabase session cookie (Next 16 renamed middleware to proxy)
supabase/
  migrations/          SQL to run in Supabase, in order
  tests/               local RLS tests
```
