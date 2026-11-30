# Lab 9 final report
30 November 2026 · Mohamad Hamida · Prompt 2

## Implemented scope
The existing Next.js 15, React, TypeScript and Prisma 6 application now supports group creation and selection, member management, expense recording, expense history and zero-sum balances. SQLite stores groups, members, expenses and individual shares. Input is validated on the server, including payer and participant membership. The client refreshes committed data after writes. Server failures display an actionable error.

## Major files
| Files | Purpose |
|---|---|
| src/app/page.tsx and globals.css | Responsive workspace, group selection, forms, history and balances |
| src/app/layout.tsx | Application metadata and font styling |
| src/app/api/groups/route.ts | Read and write HTTP endpoints |
| src/lib/db.ts, service.ts, expenses.ts | Prisma client, validation, persistence and integer-cent calculations |
| prisma/schema.prisma | Additive Group, Member, Expense and Share models alongside EnvironmentCheck |
| scripts/setup.mjs and seed.mjs | Non-destructive schema setup and repeatable demo seed |
| tests/expenses.test.ts | Calculation and SQLite integration checks |
| package.json, .gitignore and .env.example | Commands and safe local configuration |
| README.md | Setup and run instructions |

## Executed checks
- npm test passed all 3 tests. These contain checks for group creation, three members, the $60 split (+$40, -$20, -$20), a second expense, exact $10 allocations, zero-sum balances, invalid amounts, missing IDs, cross-group IDs and duplicate or empty participant lists.
- Persistence was checked by disconnecting Prisma and querying the saved group and expenses again.
- npm run lint passed.
- npm run build passed, including TypeScript validation.
- Demo seed ran twice successfully. Stable upserts preserve existing demo rows.
- Opened the production app in a browser. The seeded group rendered two expenses totaling $70 and balances of +$36.66, -$13.33 and -$23.33.

## Environment and limits
Implementation and executed checks used the local Codex workspace with Node 24.15.0. A GitHub Codespace was created from this branch at https://super-guacamole-r7gvvp6w7qjjhxjj9.github.dev and was provisioning at the last check. Cloud tool verification and installing Codex inside the cloud editor remain outstanding handout steps. Implementation was performed locally. Browser form submission and mobile viewport testing have not been executed. Database persistence was verified at the service level.

Prompt 2's scoped features are implemented. Authentication, payment processing and the broader Lab 6 approval workflow remain outside this prompt's implementation. The API is an unauthenticated teaching demo. The existing dependency install reported 6 audit findings (1 moderate, 5 high). Dependency upgrades were deferred to preserve the Lab 8 setup. Rapid duplicate requests can record separate expenses because this demo has no request idempotency key.

The dedicated branch is feature/lab9-splitsmart. The source handout's embedded agent prompt says not to push; the student's direct request to provide the finished repository authorized publishing this branch.
