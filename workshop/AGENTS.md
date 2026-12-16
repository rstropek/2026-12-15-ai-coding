<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Quality assurance

Before finishing any code change, run `npm run qa` and fix everything it reports. `npm run qa:fix` applies the safe Biome fixes automatically.

Unit tests with coverage are part of `npm run qa`. After changes to history, storage or layout also run `npm run test:e2e`.

## Project notes

`docs/` holds one German document per cross-cutting topic (architecture, secrecy, drawing lots, persistence, user interface, testing). Read the matching one before changing code in that area, see the table in `docs/README.md`. Record reasons and pitfalls there, not what the code already says.
