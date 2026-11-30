import { existsSync, copyFileSync, openSync, closeSync } from "node:fs";
import { execFileSync } from "node:child_process";
if (!existsSync(".env")) copyFileSync(".env.example", ".env");
if (!existsSync("prisma/dev.db")) closeSync(openSync("prisma/dev.db", "a"));
for (const args of [["prisma", "generate"], ["prisma", "db", "push"]]) {
  execFileSync("npx", args, { stdio: "inherit" });
}
