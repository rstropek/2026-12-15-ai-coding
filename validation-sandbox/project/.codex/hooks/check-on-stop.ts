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
