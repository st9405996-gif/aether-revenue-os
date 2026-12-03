import { execFileSync } from "node:child_process";

const args = [
  "--yes", "wrangler@4", "d1", "migrations", "apply", "aether-revenue-os",
  "--local", "--config", "workers/api/wrangler.jsonc"
];
console.log("Applying all D1 migrations to a fresh local database...");
execFileSync("npx", args, { stdio: "inherit" });
console.log("Local D1 migration chain completed successfully.");
