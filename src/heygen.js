import { requireEnv } from "./env.js";
import { requestJson } from "./http.js";

const DEFAULT_VIDEO_GENERATE_ENDPOINT = "https://api.heygen.com/v2/video/generate";
const DEFAULT_STATUS_ENDPOINT = "https://api.heygen.com/v1/video_status.get";

export function buildHeyGenV2Payload(script, options = {}) {
  const { strict = true } = options;
  const avatarId = strict ? requireEnv("HEYGEN_AVATAR_ID") : (process.env.HEYGEN_AVATAR_ID || "<HEYGEN_AVATAR_ID>");
  const voiceId = strict ? requireEnv("HEYGEN_VOICE_ID") : (process.env.HEYGEN_VOICE_ID || "<HEYGEN_VOICE_ID>");

  return {
    video_inputs: [{
      character: {
        type: "avatar",
        avatar_id: avatarId,
        avatar_style: "normal"
      },
      voice: {
        type: "text",
        input_text: script,
        voice_id: voiceId,
        speed: 1.0
      }
    }],
    dimension: {
      width: 1280,
      height: 720
    }
  };
}

export async function createHeyGenVideo(script) {
  const endpoint = process.env.HEYGEN_VIDEO_GENERATE_ENDPOINT || DEFAULT_VIDEO_GENERATE_ENDPOINT;
  const payload = buildHeyGenV2Payload(script);

  const response = await requestJson(endpoint, {
    method: "POST",
    headers: {
      "X-API-KEY": requireEnv("HEYGEN_API_KEY"),
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  return {
    endpoint,
    payload,
    response,
    videoId: extractVideoId(response)
  };
}

export async function pollHeyGenVideo(videoId) {
  const baseUrl = process.env.HEYGEN_STATUS_ENDPOINT || DEFAULT_STATUS_ENDPOINT;
  const url = new URL(baseUrl);
  url.searchParams.set("video_id", videoId);

  return requestJson(url, {
    method: "GET",
    headers: {
      "X-API-KEY": requireEnv("HEYGEN_API_KEY")
    }
  });
}

export async function listHeyGenGroupAvatars(groupId) {
  return requestJson(`https://api.heygen.com/v2/avatar_group/${groupId}/avatars`, {
    method: "GET",
    headers: {
      "X-API-KEY": requireEnv("HEYGEN_API_KEY")
    }
  });
}

export async function listHeyGenVoices() {
  return requestJson("https://api.heygen.com/v2/voices", {
    method: "GET",
    headers: {
      "X-API-KEY": requireEnv("HEYGEN_API_KEY")
    }
  });
}

export function extractVideoId(response) {
  return (
    response?.video_id ||
    response?.id ||
    response?.data?.video_id ||
    response?.data?.id ||
    response?.data?.video?.id ||
    null
  );
}
