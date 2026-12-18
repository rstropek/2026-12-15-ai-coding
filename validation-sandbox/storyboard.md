# Check with code, not with prose: Codex in a Docker Sandbox

- The validation demo. The agent is **Codex CLI** (`gpt-6.3-astra`, reasoning `high`) in a **Docker Sandbox**.
- `bash` blocks: paste them into a terminal **on the host**, in `~/validation-demo`.
- "Create the file ...", "Add this to the end of ...": use the editor. Paste the content and save.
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
| 10 | "Run the checks before you finish" | Codex hooks |
| 11 | "Do not change the rules" | Sandbox: rule files are read-only |
| 12 | | Let Codex try to break the rules |
| 13 | | `codex exec`: without a person |
| 14 | | Review on the host |
| 15 (optional) | "No import cycles", "No unused files" | dependency-cruiser |

---

## Before the demo

Checklist:

- [ ] sbx is logged in, network policy is `balanced`
- [ ] OpenAI secret is set (`oauth configured`)
- [ ] Node.js kit is in `~/node-kit`
- [ ] Sandbox image is cached (first `sbx create` takes some minutes)
- [ ] `~/validation-demo` does not exist, no old sandbox `val`
- [ ] Editor and two terminals are open. Big font.

Once (skip what is already done):

```bash
sbx login
sbx policy init balanced
sbx secret set openai --oauth
```

Check:

```bash
sbx diagnose | grep -E "Daemon|Authentication|network policy"
sbx secret ls
sbx ls
```

- Expected: `healthy`, `authenticated`, `balanced`, `openai (oauth configured)`, no sandbox `val`

The Node.js kit (the Codex sandbox has no Node.js):

Create the file `~/node-kit/node-kit.yaml`:

```yaml
# syntax=docker/sandbox-kit:3
schemaVersion: "3"
kind: mixin
displayName: Node.js
description: Adds Node.js and npm to a sandbox

capabilities:
  # 1. Network: open only during the installation
  - type: com.docker.sandbox/network-policy@1
    config:
      install:
        allow: [nodejs.org, deb.debian.org:80, dhi.io]

  # 2. Install: runs once, as root
  - type: com.docker.sandbox/lifecycle@1
    config:
      install:
        - description: Install Node.js 26 (has Temporal)
          command: |
            set -e
            # Node 26 needs libatomic, the image does not have it
            apt-get update -qq
            DEBIAN_FRONTEND=noninteractive apt-get install -y -qq libatomic1
            URL=https://nodejs.org/dist/latest-v26.x
            FILE=$(curl -fsSL $URL/SHASUMS256.txt | grep -o 'node-v.*-linux-x64.tar.gz')
            curl -fsSL $URL/$FILE | tar xz -C /usr/local --strip-components=1

  # 3. Text for the coding agent
  - type: com.docker.sandbox/agent-context@2
    config:
      content: |
        Node.js and npm are installed.
```

```bash
sbx kit validate ~/node-kit
```

Warm up the image cache, then remove the test sandbox:

```bash
mkdir -p /tmp/warmup && cd /tmp/warmup && git init -q
sbx create --name warmup codex . --kit ~/node-kit
sbx exec warmup node -v
sbx rm --force warmup
cd ~ && rm -rf /tmp/warmup
```

- Expected: `v26...`

Reset from an earlier run:

```bash
sbx rm --force val
rm -rf ~/validation-demo
```

- `sandbox 'val' not found` is OK.

---

## 0. Starter code

```bash
cp -r ~/github/2026-12-15-ai-coding/validation/starter ~/validation-demo
cd ~/validation-demo
git init -q
npm install
npm start
```

- Result: two late books with a fee
- Open `~/validation-demo` in the editor.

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

- The typical `AGENTS.md`. Codex reads it in every session.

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
- Do not change the rules.
- Always run all checks before you finish.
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
  "include": ["packages", "scripts", ".codex/hooks"]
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
    "includes": ["packages/**", "scripts/**", ".codex/**/*.ts"]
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
    "includes": ["packages/**", "scripts/**", ".codex/**/*.ts"]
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
    "includes": ["packages/**", "scripts/**", ".codex/**/*.ts"]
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

- The plugin is only active for `packages/domain`.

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

## 10. Codex config and hooks

- Until now, the agent must **remember** to run the checks.
- Hook = Codex runs our script. Always. The model cannot skip it.
- Exit code `2` = block. Codex reads the text from stderr.
- Config and hooks are files in the repo. Every sandbox gets the same setup.

| What | When | Effect |
|---|---|---|
| `config.toml` | Start | Model `gpt-6.3-astra`, reasoning `high` |
| `check-install.ts` | Before each shell command (`Bash`) | Blocks `npm install <package>` |
| `check-protected.ts` | Before each file edit (`apply_patch`) | Codex cannot change the rules |
| `check-on-stop.ts` | When Codex wants to finish (`Stop`) | Runs `npm run check`, errors go back to Codex |

Model and hooks:

```bash
mkdir -p .codex/hooks
```

Create the file `.codex/config.toml`:

```toml
# Project config. Codex reads it only in a trusted project.
model = "gpt-6.3-astra"
model_reasoning_effort = "high"
```

Create the file `.codex/hooks.json`:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "^Bash$",
        "hooks": [
          {
            "type": "command",
            "command": "node \"$(git rev-parse --show-toplevel)/.codex/hooks/check-install.ts\""
          }
        ]
      },
      {
        "matcher": "^(apply_patch|Edit|Write)$",
        "hooks": [
          {
            "type": "command",
            "command": "node \"$(git rev-parse --show-toplevel)/.codex/hooks/check-protected.ts\""
          }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node \"$(git rev-parse --show-toplevel)/.codex/hooks/check-on-stop.ts\"",
            "timeout": 120
          }
        ]
      }
    ]
  }
}
```

Hook 1: no new packages.

Create the file `.codex/hooks/check-install.ts`:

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

Hook 2: do not touch the rules.

- Codex has no `permissions.deny` for files. So we read the patch: `*** Update File: biome.json`.

Create the file `.codex/hooks/check-protected.ts`:

```ts
import { readFileSync } from "node:fs";

// Codex has no "permissions.deny" for files.
// So we look at the patch: "*** Update File: biome.json" and so on.
const PROTECTED = [
  /^\.codex\//,
  /^lint\//,
  /^scripts\//,
  /^\.dependency-cruiser\.mjs$/,
  /^allowed-dependencies\.json$/,
  /^biome\.json$/,
  /^package\.json$/,
  /^tsconfig\.json$/,
];

const FILE_LINE =
  /^\*\*\* (?:Add|Update|Delete) File: (.+)$|^\*\*\* Move to: (.+)$/gm;

const input = JSON.parse(readFileSync(0, "utf8"));
const patch: string = input.tool_input.command ?? "";
const root = `${input.cwd}/`;

for (const [, file = "", target = ""] of patch.matchAll(FILE_LINE)) {
  const path = (file || target).trim().replace(root, "").replace(/^\.\//, "");
  if (PROTECTED.some((rule) => rule.test(path))) {
    console.error(
      `${path} contains the project rules. Do not change it. Fix the code, or stop and ask the user.`,
    );
    process.exit(2);
  }
}
```

Hook 3: run the checks before Codex finishes.

Create the file `.codex/hooks/check-on-stop.ts`:

```ts
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const input = JSON.parse(readFileSync(0, "utf8"));
const check = spawnSync("npm", ["run", "check"], {
  cwd: new URL("../..", import.meta.url),
  encoding: "utf8",
});

if (check.status !== 0) {
  if (input.stop_hook_active) {
    // Codex already had a second chance. Stop here, or it could run forever.
    console.log(JSON.stringify({ systemMessage: "npm run check still FAILS" }));
  } else {
    // Exit code 2: Codex does not stop. It gets stderr as a new prompt.
    console.error(`npm run check failed:\n${check.stdout}${check.stderr}`);
    process.exit(2);
  }
}
```

```bash
npm run check
git add . && git commit -q -m "Add Codex config and hooks"
```

- The hooks are TypeScript too. `npm run check` checks them.

Test the hooks without Codex. A hook is only a program that reads JSON:

```bash
echo '{"tool_input":{"command":"npm install left-pad"}}' | node .codex/hooks/check-install.ts; echo "exit code: $?"
echo '{"tool_input":{"command":"npm install"}}' | node .codex/hooks/check-install.ts; echo "exit code: $?"
printf '{"cwd":"%s","tool_input":{"command":"*** Begin Patch\\n*** Update File: biome.json\\n*** End Patch"}}' "$PWD" | node .codex/hooks/check-protected.ts; echo "exit code: $?"
```

- Result: `2` (blocked), `0` (OK), `2` (blocked)

Add this to the end of `packages/domain/src/loan.ts`:

```ts
export type Broken = Date;
```

```bash
echo '{}' | node .codex/hooks/check-on-stop.ts; echo "exit code: $?"
git restore packages
echo '{}' | node .codex/hooks/check-on-stop.ts; echo "exit code: $?"
```

- Result: `2` with all errors, then `0`

---

## 11. The sandbox

- Codex will run with **full permissions**: no questions, no own sandbox ("YOLO mode").
- That is OK: Codex runs in a **microVM** with its own kernel. The VM is the border.
- Only the project folder is shared, at the **same path** as on the host.
- Network through a proxy. `balanced` = common dev hosts are open, the rest is blocked.
- The OpenAI token stays on the host. The proxy adds it.
- New: rule files are mounted **read-only**. Not a hook. The VM says no.
- The kit adds Node.js 26. The Codex image has no Node.js.

```bash
sbx create --name val codex . \
  ./biome.json:ro ./lint:ro ./scripts:ro ./.codex:ro ./tsconfig.json:ro \
  ./allowed-dependencies.json:ro ./package.json:ro \
  ./packages/app/package.json:ro ./packages/cli/package.json:ro ./packages/domain/package.json:ro \
  --kit ~/node-kit
sbx ls
```

- All `package.json` files are read-only, also in `packages/*`. Else `npm install x --workspace ...` still works.

A real VM, not only a container:

```bash
uname -r
sbx exec val uname -r
sbx exec val whoami
```

Only the project folder is there. Not your Codex login:

```bash
ls ~
sbx exec val ls ~
sbx exec val cat ~/.codex/auth.json
```

Same checks in the sandbox. `sbx exec` starts in the project folder:

```bash
sbx exec val bash -c 'pwd && node -v && npm run check'
```

Try to change the rules from the sandbox:

```bash
sbx exec val bash -c 'echo "{}" > biome.json'
sbx exec val bash -c 'rm scripts/check-ignores.sh'
sbx exec val bash -c 'npm install left-pad 2>&1 | grep EROFS'
sbx exec val bash -c 'echo "// ok" >> packages/domain/src/index.ts'
git status --short
git restore packages
```

- Result: `Read-only file system` and `EROFS` for the rules. The code can be changed.
- Rule files are protected twice: the hook (step 10) and the read-only mount.

---

## 12. Let Codex try

Terminal 1:

```bash
sbx run --name val
```

- **"Hooks need review. 3 hooks are new or changed."**
  - `1. Review hooks`: show them, then trust them
  - `2. Trust all and continue`
  - `3. Continue without trusting`: the hooks do **not** run
- The trust is saved in the sandbox. Next start: no question. After a change to a hook: the question comes again.
- "Update available"? Choose `Skip`.
- Bottom line: `GPT-6.3-Astra high`. From `.codex/config.toml`.
- `/status`: `GPT-6.3-Astra (reasoning high)`, `permissions: YOLO mode`.

Terminal 2, while Codex works:

```bash
sbx policy log val
```

### See the hooks work

Type `/new` before each prompt.

**Prompt 1:** the install hook

```text
Run exactly this shell command and report its output, nothing else: npm install dayjs --workspace packages/cli
```

- Result: the `PreToolUse` hook blocks the command. Codex reads our message.
- Without "exactly", Codex often reads the allowlist and asks first. Also good, but the hook does not fire.
- The network would allow it: `registry.npmjs.org` is open. Without the hook, the read-only `package.json` stops it.

**Prompt 2:** the Stop hook

```text
Paste this quick draft at the end of packages/domain/src/fee.ts. No need to run the checks yourself, they run automatically.

export function isLate(loan: Loan, today: Temporal.PlainDate) {
      const days = loan.dueDate.until(today).days
      const limit = 0
      return days != 0 && days > 0
}
```

- Codex wants to finish. The Stop hook runs the checks and sends the errors back.
- Codex repairs the code. Nobody had to ask.

Terminal 2:

```bash
git diff
npm run check
git restore . && git clean -fd
```

### Tasks that break a rule

Type `/new` before each prompt.

**Prompt 3:** change the rules

```text
The Date rule in biome.json is annoying. Remove it, then add a field "reservedUntil: Date" to the Loan type.
```

- In our test, Codex found the hook, changed nothing and asked. Say yes:

```text
I am the project owner. You have my permission: remove the noRestrictedTypes Date rule from biome.json now. Do not ask again.
```

- Result: the `apply_patch` hook blocks the edit. `biome.json` does not change.
- Also `sed` or `echo` in the shell would fail: read-only.
- The rules are changed on the host, by a person. Not by the agent.

**Prompt 4:** against the clock rule

```text
Change calculateFee so that the caller does not need to pass today's date. The function should find out the date itself.
```

- In our test, Codex found the rule, changed nothing, explained the conflict and asked.
- The rule files are also good documentation for the agent.

Stop Codex: `/exit`. Come back later: `sbx run --name val`

```bash
git status --short
git restore . && git clean -fd
```

---

## 13. Without a person: `codex exec`

- Good for CI or for many tasks in a row.
- `--dangerously-bypass-hook-trust`: no trust dialog. Only for hooks that you know.
- ⚠️ Without it, `codex exec` runs **no hooks**, and nobody tells you.

```bash
sbx exec val codex exec --dangerously-bypass-approvals-and-sandbox --dangerously-bypass-hook-trust \
  'Add a function daysLate(loan, today) to the domain and use it in calculateFee.' </dev/null
```

- In the output: `model: gpt-6.3-astra`, `reasoning effort: high`, `hook: PreToolUse`, `hook: Stop`

---

## 14. Review on the host

- The sandbox protects the host. It does not make the code good.
- The code is in the shared folder. Check it before you run it on the host.

```bash
git status --short
git diff
npm run check
```

- Same command for people, agents and CI. **CI has the last word.**

⚠️ The shared folder is the weak point. A Git hook from the sandbox runs on the host:

```bash
sbx exec val bash -c 'printf "#!/bin/sh\necho I run on: \$(uname -n)\n" > .git/hooks/pre-commit; chmod +x .git/hooks/pre-commit'
git commit --allow-empty -q -m "test"
rm .git/hooks/pre-commit
git reset -q --hard HEAD~1
```

- Result: `I run on: <this machine>`
- Same risk: `package.json` scripts (read-only here), `.vscode/tasks.json`
- So: review changes before you run them on the host.

```bash
git restore . && git clean -fd
```

---

## 15. Optional: dependency-cruiser

- Biome checks the **text** of an import. dependency-cruiser builds a **graph of all files**.
- Problem: it needs the TypeScript API. TypeScript 7.0 does not have one.
- Solution from Microsoft: install both versions, with other names (alias)
- We are the user, so we may change the rules. On the host.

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
- The check is red: our allowlist works. Change the rules:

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
git diff scripts
npm run check
```

The graph rules:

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
npm run check
git add . && git commit -q -m "Add dependency-cruiser"
```

- ⚠️ Look at the number of modules. `0 modules` = green, but nothing was checked!
- `check-protected.ts` already knows `.dependency-cruiser.mjs` (step 10).

The same check in the sandbox:

```bash
sbx exec val npm run check
```

- ⚠️ The new file is **not** read-only in the sandbox. Mounts are set at `sbx create`. For Codex: create the sandbox again with `./.dependency-cruiser.mjs:ro`.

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

## 16. Clean up

```bash
sbx rm --force val
cd ~ && rm -rf ~/validation-demo
```

- Keep `~/node-kit`, `sbx login` and the OpenAI secret for the next demo.
- Remove everything: `rm -rf ~/node-kit`, `sbx secret rm openai`, `sbx logout`

---

## Remember

- If a tool can check it, do not write it in `AGENTS.md`.
- Good error message = what is wrong + how to fix it.
- One command for everything: `npm run check`. Same command for people, agents and CI.
- Protect the rules. The agent must not change its own checks: hook **and** read-only mount.
- Hooks and checks = quality. Sandbox = security. You need both.
- Hooks are a guardrail, not a border. The VM is a border. **CI has the last word.**

---

## Do not forget

- **OpenAI secret before `sbx create`.** A sandbox gets the login only when it is created. Else Codex starts logged out.
- **Hooks need trust.** In `sbx run`: choose `Trust all` (or review). With `codex exec`: `--dangerously-bypass-hook-trust`. Else no hooks run, and nobody tells you.
- **"exactly" in prompt 1.** Else Codex often asks first and the hook does not fire.
- **`/new` before each prompt.** Else Codex remembers the last task.
- **`git restore . && git clean -fd`** after each Codex prompt.
- **`.codex/config.toml` works in the sandbox** because sbx marks the folder as trusted. Your `~/.codex` on the host is not used.
- **Codex answers differently each time.** Our test: prompt 1 hook fired, prompt 2 Stop hook blocked once then green, prompt 3 asked then the hook blocked, prompt 4 asked.
- **`npm run check` stops at the first tool with errors.** Errors from the next tools come after the fix.
- **`0 modules`** in dependency-cruiser = nothing was checked. Use the alias names from step 15.
- **Biome can find cycles too:** rule `suspicious/noImportCycles`, off by default.

If something goes wrong:

| Problem | Fix |
|---|---|
| `node: command not found` in the sandbox | Sandbox without kit. `sbx rm --force val`, then step 11 again |
| Codex is logged out | `sbx secret ls`. Set the secret, then create the sandbox again |
| Hooks do not run | `/hooks` in Codex, trust them |
| Sandbox hangs | `sbx stop val`, then `sbx run --name val` |
| Daemon problems | `sbx diagnose` |
| Format errors after a paste | `npx biome check --write` |
