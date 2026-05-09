import { loadEnv } from "./env.js";
import { parseArgs, getPrompt } from "./cli.js";
import { writeJson } from "./files.js";
import { buildSeedancePayload, createSeedanceVideo } from "./fal.js";
import { buildSeedanceBrollPrompt } from "./prompt-utils.js";

loadEnv();

const args = parseArgs();
const prompt = getPrompt(args);
const brollPrompt = buildSeedanceBrollPrompt(prompt);

if (args.dryRun) {
  console.log(JSON.stringify(buildSeedancePayload(brollPrompt), null, 2));
  process.exit(0);
}

const result = await createSeedanceVideo(brollPrompt);
const file = writeJson("seedance", result);

console.log(`Seedance response written to ${file}`);
