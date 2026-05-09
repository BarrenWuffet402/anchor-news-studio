import { loadEnv } from "./env.js";
import { parseArgs, getPrompt } from "./cli.js";
import { writeJson } from "./files.js";
import { buildHeyGenV2Payload, createHeyGenVideo } from "./heygen.js";
import { generateAnchorScript } from "./script-generator.js";

loadEnv();

const args = parseArgs();
const prompt = getPrompt(args);
const tone = args.tone || "standard";

if (args.dryRun) {
  console.log(JSON.stringify(buildHeyGenV2Payload("<claude-generated-script>", { strict: false }), null, 2));
  process.exit(0);
}

const script = await generateAnchorScript(prompt, { tone });
console.log("Generated script:\n", script, "\n");

const result = await createHeyGenVideo(script);
const file = writeJson("heygen-v2", result);

console.log(`HeyGen response written to ${file}`);
if (result.videoId) {
  console.log(`video_id=${result.videoId}`);
}
