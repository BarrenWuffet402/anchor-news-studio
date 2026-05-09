# Anchor News Studio

Generate short-form video news segments using your own avatar and voice via HeyGen, with Claude writing the anchor script and optional Seedance b-roll.

## How it works

```
User prompt + tone
    → Claude generates spoken anchor script
    → HeyGen v2/video/generate renders it with your avatar + voice
    → MP4 stored locally and served via product-owned URL
    → (optional) Seedance generates matching b-roll via fal.ai
```

The key architectural decision: use **HeyGen v2/video/generate** (not v3/video-agents). The v3 agent endpoint ignores `voice_id` and defaults to its own voice. The v2 endpoint respects both `avatar_id` and `voice_id` explicitly, giving you full control.

## Setup

### 1. Clone and install

```bash
git clone <this-repo>
cd anchor-news-studio
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Fill in `.env`:

```
ANTHROPIC_API_KEY=        # Claude API key — generates the anchor script
HEYGEN_API_KEY=           # HeyGen API key
HEYGEN_AVATAR_ID=         # Your HeyGen avatar ID (photo avatar or studio avatar)
HEYGEN_VOICE_ID=          # Your HeyGen voice ID (import from ElevenLabs or use a HeyGen voice)
FAL_KEY=                  # fal.ai key — only needed if using Seedance b-roll
```

To list all available voice IDs on your HeyGen account:

```bash
node src/heygen-voices.js
```

### 3. Start the server

```bash
PORT=3002 node src/server.js
```

Open http://localhost:3002

## Usage

1. Write a segment brief in the textarea
2. Pick a tone (Standard / Breaking News / Sensational / War Room)
3. Optionally check **Generate Seedance b-roll**
4. Hit **Create + Auto Store**

The UI polls until the video is ready, stores the MP4 locally, and shows a preview. Completed videos are also served at `/media/<video_id>.mp4`.

## Tone modes

| Tone | Best for |
|------|----------|
| Standard Briefing | Investor updates, partner briefings |
| Breaking News | Product launches, milestone announcements |
| Sensational Startup Drama | Social media, founder community posts |
| Founder War Room | Internal rallies, urgency moments |

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `ANTHROPIC_API_KEY` | Yes | Generates the anchor script with Claude |
| `HEYGEN_API_KEY` | Yes | HeyGen API access |
| `HEYGEN_AVATAR_ID` | Yes | Avatar to render |
| `HEYGEN_VOICE_ID` | Yes | Voice to use — must be a HeyGen voice ID |
| `FAL_KEY` | Optional | fal.ai key for Seedance b-roll |
| `PORT` | Optional | Server port, defaults to 3000 |

## HeyGen v2 payload

This is the exact payload sent to `POST https://api.heygen.com/v2/video/generate`:

```json
{
  "video_inputs": [{
    "character": {
      "type": "avatar",
      "avatar_id": "<HEYGEN_AVATAR_ID>",
      "avatar_style": "normal"
    },
    "voice": {
      "type": "text",
      "input_text": "<claude-generated script>",
      "voice_id": "<HEYGEN_VOICE_ID>",
      "speed": 1.0
    }
  }],
  "dimension": {
    "width": 1280,
    "height": 720
  }
}
```

Poll status at `GET https://api.heygen.com/v1/video_status.get?video_id=<id>` with `X-API-KEY` header until `status === "completed"`, then download `video_url`.

---

## Codex integration prompt

Paste this into Codex to implement the same pipeline in your own codebase:

```
Implement a video news anchor pipeline with the following architecture:

STEP 1 — Script generation (Anthropic Claude API)
- Model: claude-sonnet-4-6
- Use a system prompt that tells Claude to write only the spoken words the anchor will say
- No markdown, no stage directions, no headers, no URLs in the output
- Shape the tone via the system prompt: standard (calm/credible), breaking-news (urgent/electric), sensational (dramatic/thrilling), or war-room (intense/high-stakes)
- Return clean plain text only — this becomes input_text for HeyGen

STEP 2 — Video generation (HeyGen v2/video/generate)
POST https://api.heygen.com/v2/video/generate
Header: X-API-KEY: <HEYGEN_API_KEY>

Payload:
{
  "video_inputs": [{
    "character": {
      "type": "avatar",
      "avatar_id": "<HEYGEN_AVATAR_ID>",
      "avatar_style": "normal"
    },
    "voice": {
      "type": "text",
      "input_text": "<script from Claude>",
      "voice_id": "<HEYGEN_VOICE_ID>",
      "speed": 1.0
    }
  }],
  "dimension": { "width": 1280, "height": 720 }
}

STEP 3 — Poll for completion
GET https://api.heygen.com/v1/video_status.get?video_id=<id>
Header: X-API-KEY: <HEYGEN_API_KEY>
Poll every 5 seconds until data.status === "completed", then download data.video_url.

CRITICAL: Do NOT use v3/video-agents. That endpoint ignores voice_id and defaults to its own voice regardless of what you send. v2/video/generate is the only HeyGen endpoint that respects both avatar_id and voice_id per request.

Store all keys in environment variables:
- ANTHROPIC_API_KEY
- HEYGEN_API_KEY
- HEYGEN_AVATAR_ID
- HEYGEN_VOICE_ID
```

## Project structure

```
src/
  server.js            — HTTP server + browser UI
  jobs.js              — Job queue, polling, auto-store
  script-generator.js  — Claude script generation by tone
  heygen.js            — HeyGen v2 API (generate + poll)
  prompt-utils.js      — Seedance b-roll prompt builders
  fal.js               — fal.ai / Seedance integration
  media-store.js       — Local MP4 storage + metadata
  env.js               — .env loader
  http.js              — Fetch wrapper
stored-videos/         — Local MP4 store (gitignored)
```
