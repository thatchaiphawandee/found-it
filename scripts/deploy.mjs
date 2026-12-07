// npm run deploy: publishes this folder to Vercel production.
// Reads the two Supabase values from .env.local and passes them to the build,
// so nobody has to paste keys into the Vercel dashboard. NEXT_PUBLIC_SITE_URL is
// left out on purpose: localhost would be wrong there, and the app falls back to
// the Vercel domain (src/lib/site-url.ts).
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8").split(/\r?\n/)
    .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/))
    .filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, "")]),
);
const keys = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"];
const missing = keys.filter((k) => !env[k]);
if (missing.length) { console.error(`.env.local is missing ${missing.join(", ")}`); process.exit(1); }

const run = (args) => spawnSync("npx", ["vercel@latest", ...args], { stdio: "inherit", shell: process.platform === "win32" }).status ?? 1;

// Vercel names a project after its folder, and "Found_it" has capitals, which
// Vercel rejects. Link (or create) a lowercase project once; .vercel/ remembers it.
if (!existsSync(".vercel/project.json") && run(["link", "--yes", "--project", "found-it"]) !== 0) process.exit(1);

const args = ["deploy", "--prod", "--yes"];
for (const k of keys) args.push("--build-env", `${k}=${env[k]}`, "--env", `${k}=${env[k]}`);
process.exit(run(args));
