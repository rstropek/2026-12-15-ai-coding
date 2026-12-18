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
