import { loadEnv, requireEnv } from "./env.js";
import { writeJson } from "./files.js";
import { listHeyGenVoices } from "./heygen.js";

loadEnv();
requireEnv("HEYGEN_API_KEY");

const response = await listHeyGenVoices();
const file = writeJson("heygen-voices", response);

console.log(`HeyGen voices written to ${file}`);
printLikelyIds(response);

function printLikelyIds(payload) {
  const voices = payload?.data?.voices || payload?.voices || payload?.data || [];
  if (!Array.isArray(voices)) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  for (const voice of voices.slice(0, 30)) {
    const id = voice.voice_id || voice.id;
    const name = voice.name || voice.display_name || "unnamed";
    const language = voice.language || "";
    const gender = voice.gender || "";
    console.log(`${id || "no-id"}\t${name}\t${language}\t${gender}`);
  }
}
