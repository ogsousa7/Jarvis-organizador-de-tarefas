import { execFileSync } from "node:child_process";
import path from "node:path";

export default function setupTestDatabase(): void {
  const prismaCli = path.resolve(
    process.cwd(),
    "node_modules",
    "prisma",
    "build",
    "index.js",
  );

  execFileSync(
    process.execPath,
    [prismaCli, "db", "push", "--force-reset", "--skip-generate"],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        DATABASE_URL: "file:./test.db",
      },
    },
  );
}
