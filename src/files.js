import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function writeJson(prefix, payload) {
  mkdirSync("outputs", { recursive: true });
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const file = join("outputs", `${timestamp}-${prefix}.json`);
  writeFileSync(file, `${JSON.stringify(payload, null, 2)}\n`);
  return file;
}
