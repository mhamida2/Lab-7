# SplitSmart · Lab 9
Prompt 2 implementation by a single Codex agent in the existing Lab 8 Next.js app.

## Run
Use Node.js 22 or newer. From the repository root run these commands.

```bash
cd prototype
npm ci
npm run db:setup
npm run db:seed
npm run dev -- --hostname 0.0.0.0
```

Open port 3000. In a Codespace, open the forwarded port from the Ports panel. Setup creates a local .env only when missing and adds schema tables using Prisma db push. Existing database rows are retained. The seed can run repeatedly and uses stable IDs to avoid duplicates. SQLite data and environment files are excluded from Git.

## Features
Create and select groups, add members, record expenses with a payer and selected participants, inspect each expense's allocations, and view each member's net balance. Positive balances mean money to receive, negative balances mean money owed. Amounts use integer cents. Remainder cents are assigned by ascending member ID. Expenses and their shares are saved atomically through server-side Prisma queries.

The interface provides loading, validation, empty, and success states and adapts to narrow screens. The lab demo uses USD and explicitly identifies its lack of authentication.

## Verification
Run `npm test`, `npm run lint`, and `npm run build` after database setup. The integration test creates uniquely identified test records and removes only those records.

See [LAB9_REPORT.md](LAB9_REPORT.md) for results, file inventory and limitations.
