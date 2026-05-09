import { createHeyGenVideo } from "./heygen.js";
import { generateAnchorScript } from "./script-generator.js";
import { createSeedanceVideo } from "./fal.js";
import { storeHeyGenVideo, storeRemoteVideo, updateStoredMetadata, writePendingMetadata } from "./media-store.js";
import { buildSeedanceBrollPrompt } from "./prompt-utils.js";

const jobs = new Map();
const DEFAULT_POLL_INTERVAL_MS = 5000;
const DEFAULT_TIMEOUT_MS = 10 * 60 * 1000;

export async function createVideoJob(prompt, options = {}) {
  const { includeBroll = false, tone = "standard" } = options;

  const script = await generateAnchorScript(prompt, { tone });
  const created = await createHeyGenVideo(script);
  if (!created.videoId) {
    throw new Error("HeyGen did not return a video_id");
  }

  const metadata = writePendingMetadata(created.videoId, {
    prompt,
    script,
    tone,
    status: "submitted",
    created_at: new Date().toISOString(),
    broll_state: includeBroll ? "queued" : "not_requested"
  });

  const job = {
    video_id: created.videoId,
    prompt,
    script,
    tone,
    state: "submitted",
    created_at: metadata.created_at,
    attempts: 0,
    broll: includeBroll ? { state: "queued" } : null,
    last_error: null,
    metadata
  };

  jobs.set(created.videoId, job);
  pollUntilStored(created.videoId);
  if (includeBroll) {
    generateBroll(created.videoId, prompt, tone);
  }

  return { job, heygen: created };
}

async function generateBroll(videoId, prompt, tone = "standard") {
  const job = jobs.get(videoId);
  if (!job) return;

  if (!process.env.FAL_KEY) {
    job.broll = { state: "skipped", error: "Missing FAL_KEY." };
    job.metadata = updateStoredMetadata(videoId, { broll_state: "skipped", broll_error: "Missing FAL_KEY." });
    return;
  }

  const brollPrompt = buildSeedanceBrollPrompt(prompt, { tone });
  job.broll = { state: "generating", prompt: brollPrompt };
  job.metadata = updateStoredMetadata(videoId, { broll_state: "generating", broll_prompt: brollPrompt });

  try {
    const result = await createSeedanceVideo(brollPrompt);
    const videoUrl = extractFalVideoUrl(result.response);
    if (!videoUrl) throw new Error("Seedance did not return a video URL.");

    const brollId = `${videoId}-broll`;
    const brollMetadata = await storeRemoteVideo(brollId, videoUrl, {
      kind: "seedance_broll",
      parent_video_id: videoId,
      prompt: brollPrompt,
      model: result.model,
      seed: result.response?.seed || result.response?.data?.seed || null
    });

    job.broll = { state: "stored", local_url: brollMetadata.local_url, video_id: brollId };
    job.metadata = updateStoredMetadata(videoId, {
      broll_state: "stored",
      broll_local_url: brollMetadata.local_url,
      broll_video_id: brollId,
      broll_model: result.model
    });
  } catch (error) {
    job.broll = { state: "failed", error: error.message, prompt: brollPrompt };
    job.metadata = updateStoredMetadata(videoId, {
      broll_state: "failed",
      broll_error: error.message,
      broll_prompt: brollPrompt
    });
  }
}

export function getJob(videoId) {
  return jobs.get(videoId) || null;
}

export function listJobs() {
  return [...jobs.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

async function pollUntilStored(videoId, startedAt = Date.now()) {
  const job = jobs.get(videoId);
  if (!job) return;

  if (Date.now() - startedAt > DEFAULT_TIMEOUT_MS) {
    job.state = "timed_out";
    job.last_error = "Timed out waiting for HeyGen completion.";
    writePendingMetadata(videoId, { status: job.state });
    return;
  }

  job.attempts += 1;

  try {
    const result = await storeHeyGenVideo(videoId);
    const status = result.status?.data?.status || "unknown";

    if (result.stored) {
      job.state = "stored";
      job.metadata = result.metadata;
      return;
    }

    if (status === "failed") {
      job.state = "failed";
      job.last_error = result.status?.data?.error || "HeyGen generation failed.";
      writePendingMetadata(videoId, { status: "failed" });
      return;
    }

    job.state = status;
  } catch (error) {
    job.state = "poll_error";
    job.last_error = error.message;
  }

  setTimeout(() => pollUntilStored(videoId, startedAt), DEFAULT_POLL_INTERVAL_MS);
}

function extractFalVideoUrl(response) {
  return response?.video?.url || response?.data?.video?.url || response?.url || null;
}
