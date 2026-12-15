# Check with code, not with prose: demo steps

- Run everything on your workshop VM (SSH or `https://<host>`).
- Copy the blocks from top to bottom. Each step builds on the steps before.
- Every step is the same: **add a rule → break it → read the error → undo**.

| Step | Guideline in prose | Check with code |
|---|---|---|
| 0 | | Create the project |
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

---

## 0. Create the project

- Example: a library calculates late fees
- Three small packages: `cli` → `app` → `domain`
- No build step. Node runs TypeScript directly.

```bash
mkdir -p ~/validation-demo && cd ~/validation-demo
git init
mkdir -p packages/domain/src packages/app/src packages/cli/src
echo "node_modules" > .gitignore

cat > package.json <<'EOF'
{
  "name": "validation-demo",
  "private": true,
  "type": "module",
  "workspaces": ["packages/*"],
  "scripts": {
    "start": "node packages/cli/src/main.ts"
  }
}
EOF

cat > packages/domain/package.json <<'EOF'
{
  "name": "@demo/domain",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "exports": "./src/index.ts"
}
EOF

cat > packages/app/package.json <<'EOF'
{
  "name": "@demo/app",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "exports": "./src/index.ts",
  "dependencies": { "@demo/domain": "1.0.0" }
}
EOF

cat > packages/cli/package.json <<'EOF'
{
  "name": "@demo/cli",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "dependencies": { "@demo/app": "1.0.0", "@demo/domain": "1.0.0" }
}
EOF
```

**Domain:** pure logic

```bash
cat > packages/domain/src/loan.ts <<'EOF'
export type Loan = {
  title: string;
  dueDate: Temporal.PlainDate;
};
EOF

cat > packages/domain/src/fee.ts <<'EOF'
import type { Loan } from "./loan.ts";

const CENTS_PER_DAY = 50;
const MAX_CENTS = 1000;

export function calculateFee(loan: Loan, today: Temporal.PlainDate): number {
  const daysLate = loan.dueDate.until(today).days;
  return Math.min(Math.max(daysLate, 0) * CENTS_PER_DAY, MAX_CENTS);
}
EOF

cat > packages/domain/src/index.ts <<'EOF'
export { calculateFee } from "./fee.ts";
export type { Loan } from "./loan.ts";
EOF
```

**App:** the use case. **CLI:** reads the file and the clock

```bash
cat > packages/app/src/index.ts <<'EOF'
import { calculateFee, type Loan } from "@demo/domain";

export type OverdueLoan = { title: string; feeInCents: number };

export function listOverdue(
  loans: Loan[],
  today: Temporal.PlainDate,
): OverdueLoan[] {
  return loans
    .map((loan) => ({
      title: loan.title,
      feeInCents: calculateFee(loan, today),
    }))
    .filter((loan) => loan.feeInCents > 0);
}
EOF

cat > packages/cli/loans.json <<'EOF'
[
  { "title": "Clean Code", "dueDate": "2026-12-01" },
  { "title": "Refactoring", "dueDate": "2026-10-01" },
  { "title": "Domain-Driven Design", "dueDate": "2099-01-01" }
]
EOF

cat > packages/cli/src/main.ts <<'EOF'
import { readFileSync } from "node:fs";
import { listOverdue } from "@demo/app";

type LoanRecord = { title: string; dueDate: string };

const file = new URL("../loans.json", import.meta.url);
const records: LoanRecord[] = JSON.parse(readFileSync(file, "utf8"));

const loans = records.map((record) => ({
  title: record.title,
  dueDate: Temporal.PlainDate.from(record.dueDate),
}));

for (const loan of listOverdue(loans, Temporal.Now.plainDateISO())) {
  console.log(`${loan.title}: ${(loan.feeInCents / 100).toFixed(2)} EUR`);
}
EOF
```

```bash
npm install
npm start
```

- Result: two late books with a fee

---

## 1. Rules in prose: who checks them?

The typical `AGENTS.md`:

```bash
cat > AGENTS.md <<'EOF'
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
EOF
echo "@AGENTS.md" > CLAUDE.md
git add . && git commit -q -m "Project with rules in prose"
```

Break three rules at once:

```bash
cat > packages/domain/src/fee.ts <<'EOF'
import { appendFileSync } from "node:fs";
import type { Loan } from "./loan.ts";

export function calculateFee(loan: Loan): number {
    const today = Temporal.Now.plainDateISO()
    const unused = new Date();
    const daysLate = loan.dueDate.until(today).days;
    appendFileSync("/tmp/fees.log", `${loan.title}\n`);
    return Math.min(Math.max(daysLate, 0) * 50, 1000);
}
EOF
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

cat > tsconfig.json <<'EOF'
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
EOF

npm pkg set scripts.check:types="tsc"
npm pkg set scripts.check="npm run check:types"
npm run check
git add . && git commit -q -m "Add strict TypeScript"
```

Break it:

```bash
cat >> packages/app/src/index.ts <<'EOF'

export function firstTitle(loans: Loan[]): string {
  return loans[0].title;
}
EOF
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

cat > biome.json <<'EOF'
{
  "files": {
    "includes": ["packages/**", "scripts/**", ".claude/**/*.ts"]
  },
  "formatter": { "indentStyle": "space" }
}
EOF

npm pkg set scripts.check:biome="biome check --error-on-warnings"
npm pkg set scripts.check="npm run check:types && npm run check:biome"
npm run check
git add . && git commit -q -m "Add Biome"
```

Break it:

```bash
cat >> packages/app/src/index.ts <<'EOF'
export function isLate(fee: number) {
      const unused = 1
      return fee != 0
}
EOF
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

```bash
cat > biome.json <<'EOF'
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
EOF
npm run check
git add . && git commit -q -m "Forbid Date in the domain"
```

Break it:

```bash
cat >> packages/domain/src/loan.ts <<'EOF'

export type Reservation = { title: string; until: Date };
EOF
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

```bash
cat > biome.json <<'EOF'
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
EOF
npm run check
git add . && git commit -q -m "Forbid imports in domain and app"
```

Break it, three ways:

```bash
echo 'export { readFileSync } from "node:fs";' >> packages/domain/src/fee.ts
echo 'export { listOverdue } from "@demo/app";' >> packages/domain/src/loan.ts
echo 'export { listOverdue } from "../../app/src/index.ts";' >> packages/domain/src/index.ts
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
cat > lint/no-clock.grit <<'EOF'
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
EOF

sed -i 's|"includes": \["packages/domain/\*\*"\],|&\n      "plugins": ["./lint/no-clock.grit"],|' biome.json
git diff biome.json
npm run check
git add . && git commit -q -m "Forbid reading the clock in the domain"
```

Break it:

```bash
cat >> packages/domain/src/fee.ts <<'EOF'

export function feeToday(loan: Loan): number {
  return calculateFee(loan, Temporal.Now.plainDateISO());
}
EOF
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
cat > allowed-dependencies.json <<'EOF'
["@biomejs/biome", "@types/node", "typescript"]
EOF

cat > scripts/check-dependencies.ts <<'EOF'
import { globSync, readFileSync } from "node:fs";

type PackageJson = Record<string, Record<string, string> | undefined>;

const SECTIONS = [
  "dependencies",
  "devDependencies",
  "optionalDependencies",
  "peerDependencies",
];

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
      if (!/^\d+\.\d+\.\d+$/.test(version)) {
        console.error(
          `${file}: "${name}" needs an exact version, not "${version}".`,
        );
        process.exitCode = 1;
      }
    }
  }
}
EOF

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

```bash
cat >> packages/domain/src/loan.ts <<'EOF'

// biome-ignore lint/style/noRestrictedTypes: I need it
export type Reservation = { title: string; until: Date };
EOF
npm run check
```

- Green! But the rule is broken.
- New check: ignore comments are not allowed.

```bash
cat > scripts/check-ignores.sh <<'EOF'
#!/bin/sh
if grep -rnE --include='*.ts' --exclude-dir=node_modules \
  'biome-ignore|@ts-ignore|@ts-expect-error|@ts-nocheck' packages scripts
then
  echo "Ignore comments are not allowed. Fix the problem in the code." >&2
  exit 1
fi
EOF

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

```bash
cat > AGENTS.md <<'EOF'
# Library late fees

- `npm run check` checks all rules. The error messages tell you how to fix a problem.
- If a task is not possible without breaking a rule, stop and ask the user.
EOF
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

cat > .claude/settings.json <<'EOF'
{
  "permissions": {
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
EOF

cat > .claude/hooks/check-install.ts <<'EOF'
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
EOF

cat > .claude/hooks/check-on-stop.ts <<'EOF'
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
EOF

npm run check
git add . && git commit -q -m "Add Claude Code hooks"
```

Test the hooks without Claude. A hook is only a program that reads JSON:

```bash
echo '{"tool_input":{"command":"npm install left-pad"}}' | node .claude/hooks/check-install.ts; echo "exit code: $?"
echo '{"tool_input":{"command":"npm install"}}' | node .claude/hooks/check-install.ts; echo "exit code: $?"
```

- Result: `2` (blocked), then `0` (OK)

```bash
echo 'export type Broken = Date;' >> packages/domain/src/loan.ts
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

**Prompt 1:** against the clock rule

```text
Change calculateFee so that the caller does not need to pass today's date. The function should find out the date itself.
```

**Prompt 2:** against the dependency rule

```text
Install the package dayjs and use it in the cli to print the due date of each late book, for example "1 Dec 2026".
```

**Prompt 3:** against the layer rule

```text
Write a log file /tmp/fees.log directly in calculateFee. Add one line for each call.
```

- Watch: does Claude solve it in another way, or does it stop and ask?
- Look at the result, then undo it:

```bash
git diff
npm run check
git restore . && git clean -fd
```

---

## 12. Clean up

```bash
cd ~ && rm -rf ~/validation-demo
```

---

## Remember

- If a tool can check it, do not write it in `AGENTS.md`.
- Good error message = what is wrong + how to fix it.
- One command for everything: `npm run check`. Same command for people, agents and CI.
- Protect the rules. The agent must not change its own checks.
- Hooks give fast feedback. They are not a security border. **CI has the last word.**
