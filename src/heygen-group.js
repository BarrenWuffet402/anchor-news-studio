import { loadEnv, requireEnv } from "./env.js";
import { parseArgs } from "./cli.js";
import { writeJson } from "./files.js";
import { listHeyGenGroupAvatars } from "./heygen.js";

loadEnv();

const args = parseArgs();
const groupId = args.groupId || process.env.HEYGEN_AVATAR_GROUP_ID;

if (!groupId) {
  throw new Error("Pass --group-id GROUP_ID or set HEYGEN_AVATAR_GROUP_ID");
}

requireEnv("HEYGEN_API_KEY");

const response = await listHeyGenGroupAvatars(groupId);
const file = writeJson("heygen-group-avatars", response);

console.log(`HeyGen group avatars written to ${file}`);
printLikelyIds(response);

function printLikelyIds(payload) {
  const avatars = payload?.data?.avatars || payload?.avatars || payload?.data || [];
  if (!Array.isArray(avatars)) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  for (const avatar of avatars.slice(0, 20)) {
    const id = avatar.avatar_id || avatar.id || avatar.talking_photo_id;
    const name = avatar.name || avatar.avatar_name || avatar.display_name || "unnamed";
    console.log(`${id || "no-id"}\t${name}`);
  }
}
