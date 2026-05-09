import { requireEnv } from "./env.js";
import { requestJson } from "./http.js";

const DEFAULT_MODEL = "bytedance/seedance-2.0/fast/text-to-video";

export function buildSeedancePayload(prompt) {
  return {
    prompt,
    resolution: "720p",
    aspect_ratio: "16:9",
    duration: "5",
    generate_audio: false
  };
}

export async function createSeedanceVideo(prompt) {
  const model = process.env.SEEDANCE_MODEL || DEFAULT_MODEL;
  const endpoint = `https://fal.run/${model}`;
  const payload = buildSeedancePayload(prompt);

  const response = await requestJson(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Key ${requireEnv("FAL_KEY")}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  return {
    endpoint,
    model,
    payload,
    response
  };
}
