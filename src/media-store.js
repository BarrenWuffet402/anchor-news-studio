import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pollHeyGenVideo } from "./heygen.js";

const STORE_DIR = "stored-videos";

export function getStoredVideoPath(videoId) {
  return join(STORE_DIR, `${safeVideoId(videoId)}.mp4`);
}

export function getStoredMetadataPath(videoId) {
  return join(STORE_DIR, `${safeVideoId(videoId)}.json`);
}

export function readStoredMetadata(videoId) {
  const path = getStoredMetadataPath(videoId);
  if (!existsSync(path)) {
    return null;
  }

  return JSON.parse(readFileSync(path, "utf8"));
}

export function listStoredVideos() {
  if (!existsSync(STORE_DIR)) {
    return [];
  }

  return readdirSync(STORE_DIR)
    .filter((file) => file.endsWith(".json"))
    .map((file) => JSON.parse(readFileSync(join(STORE_DIR, file), "utf8")))
    .sort((a, b) => String(b.created_at || b.stored_at).localeCompare(String(a.created_at || a.stored_at)));
}

export function writePendingMetadata(videoId, data) {
  mkdirSync(STORE_DIR, { recursive: true });

  const existing = readStoredMetadata(videoId) || {};
  const metadata = {
    ...existing,
    video_id: videoId,
    status: data.status || existing.status || "submitted",
    prompt: data.prompt || existing.prompt || null,
    created_at: data.created_at || existing.created_at || new Date().toISOString(),
    session_id: data.session_id || existing.session_id || null,
    local_url: existing.local_url || null,
    duration: existing.duration || null
  };

  writeFileSync(getStoredMetadataPath(videoId), `${JSON.stringify(metadata, null, 2)}\n`);
  return metadata;
}

export function updateStoredMetadata(videoId, data) {
  mkdirSync(STORE_DIR, { recursive: true });
  const metadata = {
    ...(readStoredMetadata(videoId) || {}),
    ...data,
    video_id: videoId,
    updated_at: new Date().toISOString()
  };

  writeFileSync(getStoredMetadataPath(videoId), `${JSON.stringify(metadata, null, 2)}\n`);
  return metadata;
}

export async function storeRemoteVideo(videoId, sourceUrl, metadata = {}) {
  mkdirSync(STORE_DIR, { recursive: true });

  const videoPath = getStoredVideoPath(videoId);
  if (!existsSync(videoPath)) {
    const response = await fetch(sourceUrl);
    if (!response.ok) {
      throw new Error(`Download failed ${response.status} ${response.statusText}`);
    }

    const bytes = Buffer.from(await response.arrayBuffer());
    writeFileSync(videoPath, bytes);
  }

  return updateStoredMetadata(videoId, {
    status: "completed",
    stored_at: new Date().toISOString(),
    local_url: `/media/${safeVideoId(videoId)}.mp4`,
    source_url_expires: getUrlParam(sourceUrl, "Expires"),
    ...metadata
  });
}

export async function storeHeyGenVideo(videoId) {
  const status = await pollHeyGenVideo(videoId);
  const data = status?.data || {};

  if (data.status !== "completed" || !data.video_url) {
    writePendingMetadata(videoId, {
      status: data.status || "unknown",
      created_at: data.created_at || null
    });

    return {
      stored: false,
      reason: "video_not_ready",
      status
    };
  }

  mkdirSync(STORE_DIR, { recursive: true });

  const metadata = await storeRemoteVideo(videoId, data.video_url, {
    status: data.status,
    duration: data.duration,
    thumbnail_url: data.thumbnail_url || null,
    caption_url: data.caption_url || null,
    video_url_caption: data.video_url_caption || null,
    source_video_url_expires: getUrlParam(data.video_url, "Expires")
  });

  return {
    stored: true,
    metadata,
    status
  };
}

export function safeVideoId(videoId) {
  if (!/^[a-zA-Z0-9_-]+$/.test(videoId || "")) {
    throw new Error("Invalid video ID");
  }

  return videoId;
}

function getUrlParam(rawUrl, name) {
  try {
    return new URL(rawUrl).searchParams.get(name);
  } catch {
    return null;
  }
}
