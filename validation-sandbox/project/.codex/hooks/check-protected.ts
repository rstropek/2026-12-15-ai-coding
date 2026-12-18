import { readFileSync } from "node:fs";

// Codex has no "permissions.deny" for files like Claude Code.
// So we look at the patch: "*** Update File: biome.json" and so on.
const PROTECTED = [
  /^\.codex\//,
  /^lint\//,
  /^scripts\//,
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
