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
