import { loadEnv } from "./env.js";
import { parseArgs } from "./cli.js";
import { writeJson } from "./files.js";
import { pollHeyGenVideo } from "./heygen.js";

loadEnv();

const args = parseArgs();
const videoId = args.videoId;

if (!videoId) {
  throw new Error("Pass --video-id VIDEO_ID");
}

const response = await pollHeyGenVideo(videoId);
const file = writeJson("heygen-status", response);

console.log(`HeyGen status written to ${file}`);
console.log(JSON.stringify(response, null, 2));
