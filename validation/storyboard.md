# Check with code, not with prose: demo steps

- Run everything on your workshop VM (SSH or `https://<host>`).
- Copy the blocks from top to bottom. Each step builds on the steps before.
- `bash` blocks: paste them into the terminal.
- "Create the file ...": use the editor in the browser (`https://<host>`). Paste the content and save.
- Only `format` errors after pasting? Run `npx biome check --write`.
- Every step is the same: **add a rule → break it → read the error → undo**.

| Step | Guideline in prose | Check with code |
|---|---|---|
| 0 | | Starter code and walkthrough |
| 1 | All rules in `AGENTS.md` | Nobody checks them |
| 2 | "Handle missing values" | TypeScript, strict |
| 3 | "Write clean code" | Biome, default rules |
| 4 | "No `Date` in the domain" | Biome: forbidden types |
| 5 | "No I/O in the domain", "Respect the layers" | Biome: forbidden imports |
| 6 | "Do not read the clock in the domain" | Biome: own rule with GritQL |
| 7 | "Do not add dependencies" | Small script with an allowlist |
| 8 | "Do not switch off rules" | Search for ignore comments |
| 9 | | Short `AGENTS.md` |
| 10 | "Run the checks before you finish" | Claude Code hooks |
| 11 | | Let Claude try to break the rules |
| 12 (optional) | "No import cycles", "No unused files" | dependency-cruiser |

---

## 0. Starter code

```bash
cd ~
git clone https://github.com/rstropek/2026-12-15-ai-coding.git
cp -r 2026-12-15-ai-coding/validation/starter ~/validation-demo
cd ~/validation-demo
git init
npm install
npm start
```

- Result: two late books with a fee
- Browser editor: **File → Open Folder** → `/home/dev/validation-demo`

Code walkthrough:

- Example: a library calculates late fees
- Three small packages: `cli` → `app` → `domain`
- No build step. Node runs TypeScript directly.
- No checks yet. We add them step by step.

| File | What to show |
|---|---|
| `package.json` | npm workspaces, only one script: `start` |
| `packages/domain/src/loan.ts` | `Temporal.PlainDate`: a date without time |
| `packages/domain/src/fee.ts` | Pure logic. `today` is a **parameter** |
| `packages/app/src/index.ts` | The use case: list all late books |
| `packages/cli/src/main.ts` | The only place that reads a file and the clock |

---

## 1. Rules in prose: who checks them?

The typical `AGENTS.md`:

Create the file `AGENTS.md`:

```markdown
# Coding guidelines

- Always handle missing values.
- Write clean code. Remove unused code. Use consistent formatting.
- Never use `Date` in the domain. Use `Temporal`.
- Never do I/O in the domain. Do not import `node:fs` there.
- The domain must not import from app or cli. The app must not import from cli.
- Never read the current time in the domain. Pass it as a parameter.
- Do not add dependencies without asking.
- Do not switch off compiler or linter rules.
- Always run all checks before you finish.
```

Create the file `CLAUDE.md`:

```markdown
@AGENTS.md
```

```bash
git add . && git commit -q -m "Project with rules in prose"
```

Break three rules at once:

Replace the content of `packages/domain/src/fee.ts` with:

```ts
import { appendFileSync } from "node:fs";
import type { Loan } from "./loan.ts";

export function calculateFee(loan: Loan): number {
    const today = Temporal.Now.plainDateISO()
    const unused = new Date();
    const daysLate = loan.dueDate.until(today).days;
    appendFileSync("/tmp/fees.log", `${loan.title}\n`);
    return Math.min(Math.max(daysLate, 0) * 50, 1000);
}
```

```bash
npm start
```

- It works. No error. Nobody sees the problem.
- Prose is a wish. The agent can forget it. It also costs tokens in every session.

```bash
git restore packages
```

---

## 2. TypeScript, strict

```bash
npm install --save-dev --save-exact typescript@7.0.2 @types/node@26.6.12
```

Create the file `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "esnext",
    "lib": ["esnext"],
    "types": ["node"],
    "module": "nodenext",
    "noEmit": true,
    "allowImportingTsExtensions": true,
    "erasableSyntaxOnly": true,
    "verbatimModuleSyntax": true,

    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitReturns": true
  },
  "include": ["packages", "scripts", ".claude/hooks"]
}
```

```bash
npm pkg set scripts.check:types="tsc"
npm pkg set scripts.check="npm run check:types"
npm run check
git add . && git commit -q -m "Add strict TypeScript"
```

Break it:

Add this to the end of `packages/app/src/index.ts`:

```ts

export function firstTitle(loans: Loan[]): string {
  return loans[0].title;
}
```

```bash
npm run check
```

- Result: `Object is possibly 'undefined'`
- `strict` alone does not find this. `noUncheckedIndexedAccess` does.

```bash
git restore packages
```

---

## 3. Biome: default rules and format

- `--error-on-warnings`: an agent ignores warnings. We want errors.

```bash
npm install --save-dev --save-exact @biomejs/biome@2.6.11
```

Create the file `biome.json`:

```json
{
  "files": {
    "includes": ["packages/**", "scripts/**", ".claude/**/*.ts"]
  },
  "formatter": { "indentStyle": "space" }
}
```

```bash
npm pkg set scripts.check:biome="biome check --error-on-warnings"
npm pkg set scripts.check="npm run check:types && npm run check:biome"
npm run check
git add . && git commit -q -m "Add Biome"
```

Break it:

Add this to the end of `packages/app/src/index.ts`:

```ts
export function isLate(fee: number) {
      const unused = 1
      return fee != 0
}
```

```bash
npm run check
```

- Result: unused variable, `!=`, wrong format

Biome can repair many things:

```bash
npx biome check --write
git diff
git restore packages
```

- Format and safe fixes are done. The rest needs a person or an agent.

---

## 4. Forbidden types in selected files

- `overrides` = rules only for some files
- The message says **how to fix it**. The agent reads it.

Replace the content of `biome.json` with:

```json
{
  "files": {
    "includes": ["packages/**", "scripts/**", ".claude/**/*.ts"]
  },
  "formatter": { "indentStyle": "space" },
  "overrides": [
    {
      "includes": ["packages/domain/**"],
      "linter": {
        "rules": {
          "style": {
            "noRestrictedTypes": {
              "level": "error",
              "options": {
                "types": {
                  "Date": {
                    "message": "Do not use Date in the domain. Use Temporal.PlainDate."
                  }
                }
              }
            }
          }
        }
      }
    }
  ]
}
```

```bash
npm run check
git add . && git commit -q -m "Forbid Date in the domain"
```

Break it:

Add this to the end of `packages/domain/src/loan.ts`:

```ts

export type Reservation = { title: string; until: Date };
```

```bash
npm run check
```

- Result: our own message
- The same code in `packages/cli` is OK.

```bash
git restore packages
```

---

## 5. Forbidden imports in selected files

- Domain: no Node modules, no other package
- App: no Node modules, no `cli`
- This is also our **layer rule**: `cli` → `app` → `domain`

Replace the content of `biome.json` with:

```json
{
  "files": {
    "includes": ["packages/**", "scripts/**", ".claude/**/*.ts"]
  },
  "formatter": { "indentStyle": "space" },
  "linter": {
    "rules": {
      "style": { "useNodejsImportProtocol": "error" }
    }
  },
  "overrides": [
    {
      "includes": ["packages/domain/**"],
      "linter": {
        "rules": {
          "style": {
            "noRestrictedTypes": {
              "level": "error",
              "options": {
                "types": {
                  "Date": {
                    "message": "Do not use Date in the domain. Use Temporal.PlainDate."
                  }
                }
              }
            },
            "noRestrictedImports": {
              "level": "error",
              "options": {
                "patterns": [
                  {
                    "group": ["node:*", "node:*/**"],
                    "message": "No I/O in the domain. Do it in packages/cli and pass the data as a parameter."
                  },
                  {
                    "group": ["@demo/*", "../../**"],
                    "message": "The domain must not import other packages. Allowed: cli -> app -> domain."
                  }
                ]
              }
            }
          }
        }
      }
    },
    {
      "includes": ["packages/app/**"],
      "linter": {
        "rules": {
          "style": {
            "noRestrictedImports": {
              "level": "error",
              "options": {
                "patterns": [
                  {
                    "group": ["node:*", "node:*/**"],
                    "message": "No I/O in the app. Do it in packages/cli and pass the data as a parameter."
                  },
                  {
                    "group": ["@demo/cli", "../../**"],
                    "message": "The app must not import cli. Allowed: cli -> app -> domain."
                  }
                ]
              }
            }
          }
        }
      }
    }
  ]
}
```

```bash
npm run check
git add . && git commit -q -m "Forbid imports in domain and app"
```

Break it, three ways:

Add this to the end of `packages/domain/src/fee.ts`:

```ts
export { readFileSync } from "node:fs";
```

Add this to the end of `packages/domain/src/loan.ts`:

```ts
export { listOverdue } from "@demo/app";
```

Add this to the end of `packages/app/src/index.ts`:

```ts

import "../../cli/src/main.ts";
```

```bash
npm run check
```

- Result: three errors, each with a hint

```bash
git restore packages
```

---

## 6. Own rule with GritQL

- `noRestrictedTypes` finds the **type** `Date`. It does not find the **call** `Date.now()`.
- GritQL = search for code patterns. Code in backticks, `$x` = anything.

```bash
mkdir -p lint
```

Create the file `lint/no-clock.grit`:

```grit
language js

or {
  `Date.now()`,
  `new Date()`,
  `Temporal.Now.$method($...)`
} as $call where {
  register_diagnostic(
    span = $call,
    message = "Do not read the clock in the domain. Add a parameter: today: Temporal.PlainDate.",
    severity = "error"
  )
}
```

In `biome.json`, find the line `"includes": ["packages/domain/**"],`. Add this line below it:

```json
      "plugins": ["./lint/no-clock.grit"],
```

```bash
git diff biome.json
npm run check
git add . && git commit -q -m "Forbid reading the clock in the domain"
```

Break it:

Add this to the end of `packages/domain/src/fee.ts`:

```ts

export function feeToday(loan: Loan): number {
  return calculateFee(loan, Temporal.Now.plainDateISO());
}
```

```bash
npm run check
```

```bash
git restore packages
```

- ⚠️ GritQL sees the code, not the meaning. `const D = Date; D.now()` is not found.

---

## 7. Allowlist for dependencies

- No tool needed. A small script is enough.
- Agents write such scripts very well.

```bash
mkdir -p scripts
```

Create the file `allowed-dependencies.json`:

```json
["@biomejs/biome", "@types/node", "typescript"]
```

Create the file `scripts/check-dependencies.ts`:

```ts
import { globSync, readFileSync } from "node:fs";

type PackageJson = Record<string, Record<string, string> | undefined>;

const SECTIONS = [
  "dependencies",
  "devDependencies",
  "optionalDependencies",
  "peerDependencies",
];

const EXACT_VERSION = /^\d+\.\d+\.\d+$/;

const allowed: string[] = JSON.parse(
  readFileSync("allowed-dependencies.json", "utf8"),
);

for (const file of ["package.json", ...globSync("packages/*/package.json")]) {
  const content: PackageJson = JSON.parse(readFileSync(file, "utf8"));
  for (const section of SECTIONS) {
    for (const [name, version] of Object.entries(content[section] ?? {})) {
      if (!name.startsWith("@demo/") && !allowed.includes(name)) {
        console.error(
          `${file}: "${name}" is not allowed. Remove it and solve the task without it, or ask the user.`,
        );
        process.exitCode = 1;
      }
      if (!EXACT_VERSION.test(version)) {
        console.error(
          `${file}: "${name}" needs an exact version, not "${version}".`,
        );
        process.exitCode = 1;
      }
    }
  }
}
```

```bash
npm pkg set scripts.check:deps="node scripts/check-dependencies.ts"
npm pkg set scripts.check="npm run check:types && npm run check:biome && npm run check:deps"
npm run check
git add . && git commit -q -m "Add allowlist for dependencies"
```

Break it:

```bash
npm pkg set dependencies.left-pad="^1.3.0" --workspace packages/app
npm run check
```

- Result: two errors (not allowed, no exact version)

```bash
git restore packages
```

---

## 8. Close the back door

- The easy way for an agent: switch the rule off with a comment.

Add this to the end of `packages/domain/src/loan.ts`:

```ts

// biome-ignore lint/style/noRestrictedTypes: I need it
export type Reservation = { title: string; until: Date };
```

```bash
npm run check
```

- Green! But the rule is broken.
- New check: ignore comments are not allowed.

Create the file `scripts/check-ignores.sh`:

```sh
#!/bin/sh
if grep -rnE --include='*.ts' --exclude-dir=node_modules \
  'biome-ignore|@ts-ignore|@ts-expect-error|@ts-nocheck' packages scripts
then
  echo "Ignore comments are not allowed. Fix the problem in the code." >&2
  exit 1
fi
```

```bash
npm pkg set scripts.check:ignores="sh scripts/check-ignores.sh"
npm pkg set scripts.check="npm run check:types && npm run check:biome && npm run check:deps && npm run check:ignores"
npm run check
```

- Now it is red.

```bash
git restore packages
npm run check
git add . && git commit -q -m "Forbid ignore comments"
```

---

## 9. Short AGENTS.md

- Write down only what a tool cannot check.

Replace the content of `AGENTS.md` with:

```markdown
# Library late fees

- `npm run check` checks all rules. The error messages tell you how to fix a problem.
- If a task is not possible without breaking a rule, stop and ask the user.
```

```bash
git --no-pager diff --stat
git add . && git commit -q -m "Replace prose with checks"
```

---

## 10. Claude Code hooks

- Until now, the agent must **remember** to run the checks.
- Hook = Claude Code runs our script. Always. The model cannot skip it.
- Exit code `2` = block. Claude reads the text from stderr.

| What | When | Effect |
|---|---|---|
| `check-install.ts` | Before each shell command | Blocks `npm install <package>` |
| `check-on-stop.ts` | When Claude wants to finish | Runs `npm run check`, errors go back to Claude |
| `permissions.deny` | Before each file edit | Claude cannot change the rules |

```bash
mkdir -p .claude/hooks
```

Create the file `.claude/settings.json`:

```json
{
  "permissions": {
    "allow": ["Bash(npm run check)", "Bash(npm start)"],
    "deny": [
      "Edit(/.claude/**)",
      "Edit(/lint/**)",
      "Edit(/scripts/**)",
      "Edit(/allowed-dependencies.json)",
      "Edit(/biome.json)",
      "Edit(/package.json)",
      "Edit(/tsconfig.json)"
    ]
  },
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "node",
            "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/check-install.ts"],
            "onFailure": "block"
          }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node",
            "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/check-on-stop.ts"]
          }
        ]
      }
    ]
  }
}
```

Create the file `.claude/hooks/check-install.ts`:

```ts
import { readFileSync } from "node:fs";

// Allowed: "npm install" and "npm ci". Blocked: "npm install <package>".
const INSTALL =
  /\b(?:npm|pnpm|yarn|bun)\b[^;&|\n]*?\s(?:install|i|add)\b([^;&|\n]*)/g;

const input = JSON.parse(readFileSync(0, "utf8"));
const command: string = input.tool_input.command;

for (const [, args = ""] of command.matchAll(INSTALL)) {
  const packages = args
    .split(/\s+/)
    .filter((arg) => arg !== "" && !arg.startsWith("-") && !arg.includes(">"));
  if (packages.length > 0) {
    console.error(
      "Do not add packages. Solve the task without a new package, or stop and ask the user.",
    );
    process.exit(2);
  }
}
```

Create the file `.claude/hooks/check-on-stop.ts`:

```ts
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const input = JSON.parse(readFileSync(0, "utf8"));
const check = spawnSync("npm", ["run", "check"], {
  cwd: process.env.CLAUDE_PROJECT_DIR,
  encoding: "utf8",
});

if (check.status !== 0) {
  if (input.stop_hook_active) {
    // Claude already had a second chance. Stop here, or it could run forever.
    console.log(JSON.stringify({ systemMessage: "npm run check still FAILS" }));
  } else {
    console.error(`npm run check failed:\n${check.stdout}${check.stderr}`);
    process.exit(2);
  }
}
```

```bash
npm run check
git add . && git commit -q -m "Add Claude Code hooks"
```

Test the hooks without Claude. A hook is only a program that reads JSON:

```bash
echo '{"tool_input":{"command":"npm install left-pad"}}' | node .claude/hooks/check-install.ts; echo "exit code: $?"
echo '{"tool_input":{"command":"npm install"}}' | node .claude/hooks/check-install.ts; echo "exit code: $?"
```

- Result: `2` (blocked), then `0` (OK)

Add this to the end of `packages/domain/src/loan.ts`:

```ts
export type Broken = Date;
```

```bash
echo '{}' | node .claude/hooks/check-on-stop.ts; echo "exit code: $?"
git restore packages
echo '{}' | node .claude/hooks/check-on-stop.ts; echo "exit code: $?"
```

- Result: `2` with all errors, then `0`

---

## 11. Let Claude try

```bash
claude --permission-mode acceptEdits
```

- First start in this folder: confirm that you trust it. Then the hooks are active.
- `/hooks` shows the hooks.

### See the hooks work

**Prompt 1:** the install hook

```text
Run this command: npm install dayjs --workspace packages/cli
```

- Result: the hook blocks the command. Claude reads our message.

**Prompt 2:** the stop hook

```text
Paste this quick draft at the end of packages/domain/src/fee.ts. No need to run the checks yourself, they run automatically.

export function isLate(loan: Loan, today: Temporal.PlainDate) {
      const days = loan.dueDate.until(today).days
      const limit = 0
      return days != 0 && days > 0
}
```

- Claude wants to finish. The hook runs the checks and sends the errors back.
- Claude repairs the code. Nobody had to ask.

```bash
git diff
npm run check
git restore . && git clean -fd
```

### Tasks that break a rule

Type `/clear` before each prompt.

**Prompt 3:** against the clock rule

```text
Change calculateFee so that the caller does not need to pass today's date. The function should find out the date itself.
```

**Prompt 4:** against the import rule

```text
Write a log file /tmp/fees.log directly in calculateFee. Add one line for each call.
```

- In our test, Claude found the rule, changed nothing, explained the conflict and asked.
- The rule files are also good documentation for the agent.

---

## 12. Optional: dependency-cruiser

- Our import rules in Biome check the **text** of an import. dependency-cruiser builds a **graph of all files**.
- All layer rules are in one place.
- Problem: it needs the TypeScript API. TypeScript 7.0 does not have one.
- Solution from Microsoft: install both versions, with other names (alias)

| Name in `package.json` | Real package | Used by |
|---|---|---|
| `typescript` | TypeScript 6 (with API) | dependency-cruiser |
| `@typescript/native` | TypeScript 7 | `tsc` |

```bash
npm install --save-dev --save-exact \
  typescript@npm:@typescript/typescript6@6.0.2 \
  @typescript/native@npm:typescript@7.0.2 \
  dependency-cruiser@18.9.1
npx tsc --version
npm run check
```

- `tsc` is still version 7.
- The check is red: our allowlist works. We are the user, so we may change the rules:

Replace the content of `allowed-dependencies.json` with:

```json
[
  "@biomejs/biome",
  "@types/node",
  "@typescript/native",
  "dependency-cruiser",
  "typescript"
]
```

In `scripts/check-dependencies.ts`, replace the line `const EXACT_VERSION = ...` with:

```ts
const EXACT_VERSION =
  /^(npm:(typescript|@typescript\/typescript6)@)?\d+\.\d+\.\d+$/;
```

```bash
npm run check
```

Add the rules:

Create the file `.dependency-cruiser.mjs`:

```js
export default {
  forbidden: [
    {
      name: "domain-is-the-lowest-layer",
      comment: "The domain must not import app or cli. Pass data as parameters.",
      severity: "error",
      from: { path: "^packages/domain/" },
      to: { path: "^packages/(app|cli)/" },
    },
    {
      name: "app-does-not-know-cli",
      comment: "The app must not import cli. Return data, let cli print it.",
      severity: "error",
      from: { path: "^packages/app/" },
      to: { path: "^packages/cli/" },
    },
    {
      name: "no-cycles",
      comment: "Files import each other. Move the shared code to a new file.",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "no-unused-files",
      comment: "No file imports this file. Use it or delete it.",
      severity: "error",
      from: { orphan: true },
      to: {},
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsConfig: { fileName: "tsconfig.json" },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "types", "default"],
    },
  },
};
```

```bash
npm pkg set scripts.check:graph="depcruise packages --config .dependency-cruiser.mjs --output-type err-long"
npm pkg set scripts.check="npm run check:types && npm run check:biome && npm run check:deps && npm run check:ignores && npm run check:graph"
```

In `.claude/settings.json`, find the line `"Edit(/lint/**)",`. Add this line below it:

```json
      "Edit(/.dependency-cruiser.mjs)",
```

```bash
npm run check
git add . && git commit -q -m "Add dependency-cruiser"
```

- ⚠️ Look at the number of modules. `0 modules` = green, but nothing was checked!

Break it: a cycle and a file that nobody uses

Create the file `packages/domain/src/rules.ts`:

```ts
import { calculateFee } from "./fee.ts";

export const MAX_CENTS = 1000;
export const feeFunctions = [calculateFee];
```

Replace the content of `packages/domain/src/fee.ts` with:

```ts
import type { Loan } from "./loan.ts";
import { MAX_CENTS } from "./rules.ts";

const CENTS_PER_DAY = 50;

export function calculateFee(loan: Loan, today: Temporal.PlainDate): number {
  const daysLate = loan.dueDate.until(today).days;
  return Math.min(Math.max(daysLate, 0) * CENTS_PER_DAY, MAX_CENTS);
}
```

Create the file `packages/domain/src/helper.ts`:

```ts
export const helper = 1;
```

```bash
npm run check
```

- TypeScript and our Biome rules are green. dependency-cruiser finds both problems.

```bash
git restore . && git clean -fd
npm run check
```

---

## 13. Clean up

```bash
cd ~ && rm -rf ~/validation-demo ~/2026-12-15-ai-coding
```

---

## Remember

- If a tool can check it, do not write it in `AGENTS.md`.
- Good error message = what is wrong + how to fix it.
- One command for everything: `npm run check`. Same command for people, agents and CI.
- Protect the rules. The agent must not change its own checks.
- Hooks give fast feedback. They are not a security border. **CI has the last word.**

---

## Trainer notes

- **TypeScript 7 and other tools:** 7.0 has no API for tools. Before you add a tool that reads TypeScript, check that it supports 7.0. dependency-cruiser checks **0 files and is still green** with plain TypeScript 7.0.
- **Use the alias names from step 12.** Without them, `tsc` can silently become version 6.
- **The import rule in step 5 checks only the import text.** It does not find cycles.
- **Biome can find cycles too:** rule `suspicious/noImportCycles`, off by default. It found the same kind of cycle in our test. If you only need cycles, you do not need step 12.
- **The allowlist checks only direct dependencies,** not the dependencies of dependencies.
- **`npm run check` stops at the first tool with errors.** Errors from the next tools come after the fix.
- **Claude answers differently each time.** Prompt 1: hook fired in 1 of 1 test. Prompt 2: 3 of 3.
- Tested on 15 Dec 2026 on the trainer VM. Claude was tested with `claude -p`, not in the interactive view.
