import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname } from "node:path";
import { loadEnv } from "./env.js";
import { pollHeyGenVideo } from "./heygen.js";
import { createVideoJob, getJob, listJobs } from "./jobs.js";
import {
  getStoredVideoPath,
  listStoredVideos,
  readStoredMetadata,
  safeVideoId,
  storeHeyGenVideo
} from "./media-store.js";

loadEnv();

const PORT = Number(process.env.PORT || 3000);

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === "GET" && url.pathname === "/") {
      return sendHtml(res, pageHtml(url.searchParams.get("videoId")));
    }

    if (req.method === "GET" && url.pathname.startsWith("/api/status/")) {
      const videoId = safeVideoId(url.pathname.split("/").pop());
      const status = await pollHeyGenVideo(videoId);
      const stored = readStoredMetadata(videoId);
      const job = getJob(videoId);
      return sendJson(res, { status, stored, job });
    }

    if (req.method === "POST" && url.pathname === "/api/store") {
      const body = await readJson(req);
      const videoId = safeVideoId(body.videoId);
      const result = await storeHeyGenVideo(videoId);
      return sendJson(res, result);
    }

    if (req.method === "POST" && url.pathname === "/api/videos") {
      const body = await readJson(req);
      const prompt = String(body.prompt || "").trim();
      if (!prompt) {
        return sendJson(res, { error: "Prompt is required." }, 400);
      }

      const tone = String(body.tone || "standard");
      const result = await createVideoJob(prompt, {
        includeBroll: Boolean(body.includeBroll),
        tone
      });
      return sendJson(res, result, 201);
    }

    if (req.method === "GET" && url.pathname === "/api/videos") {
      const storedAssets = listStoredVideos();
      return sendJson(res, {
        jobs: listJobs(),
        stored: storedAssets.filter((item) => item.kind !== "seedance_broll"),
        assets: storedAssets
      });
    }

    if ((req.method === "GET" || req.method === "HEAD") && url.pathname.startsWith("/media/")) {
      const fileName = url.pathname.split("/").pop();
      const videoId = safeVideoId(fileName.replace(/\.mp4$/, ""));
      const path = getStoredVideoPath(videoId);

      if (!existsSync(path)) {
        return sendJson(res, { error: "Video has not been stored locally yet." }, 404);
      }

      return sendFile(req, res, path);
    }

    return sendJson(res, { error: "Not found" }, 404);
  } catch (error) {
    return sendJson(res, { error: error.message }, 500);
  }
});

server.listen(PORT, () => {
  console.log(`Anchor video demo running at http://localhost:${PORT}`);
});

function pageHtml(initialVideoId) {
  const value = initialVideoId || "874cbcd5ac714e3297ebffbef1299303";

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Anchor News Studio</title>
    <style>
      :root {
        color-scheme: light;
        --bg: #f7f7f4;
        --panel: #ffffff;
        --ink: #1f2328;
        --muted: #65717d;
        --line: #d9ded7;
        --accent: #145c52;
        --accent-2: #b5482a;
        --tone-bg: #f0f4f8;
      }

      * { box-sizing: border-box; }

      body {
        margin: 0;
        background: var(--bg);
        color: var(--ink);
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }

      main {
        width: min(1160px, calc(100vw - 32px));
        margin: 28px auto;
        display: grid;
        grid-template-columns: minmax(0, 1fr) 400px;
        gap: 20px;
      }

      header {
        grid-column: 1 / -1;
        display: flex;
        justify-content: space-between;
        gap: 16px;
        align-items: end;
        border-bottom: 1px solid var(--line);
        padding-bottom: 18px;
      }

      h1 { margin: 0; font-size: 28px; line-height: 1.1; font-weight: 700; }
      .sub { margin: 8px 0 0; color: var(--muted); font-size: 14px; }

      .workspace { display: grid; gap: 16px; }

      .stage {
        background: #111;
        border: 1px solid #0b0b0b;
        border-radius: 8px;
        overflow: hidden;
        aspect-ratio: 16 / 9;
        display: grid;
        place-items: center;
      }

      video { width: 100%; height: 100%; display: block; background: #111; }
      .empty { color: #d6d6d6; font-size: 14px; }

      .panel {
        background: var(--panel);
        border: 1px solid var(--line);
        border-radius: 8px;
        padding: 16px;
      }

      .field-label {
        display: block;
        font-size: 13px;
        color: var(--muted);
        margin-bottom: 6px;
        margin-top: 14px;
      }

      .field-label:first-child { margin-top: 0; }

      input, textarea, select {
        width: 100%;
        border: 1px solid var(--line);
        border-radius: 6px;
        padding: 10px 11px;
        font: inherit;
        background: #fff;
        color: var(--ink);
      }

      input { min-height: 42px; }
      textarea { min-height: 100px; resize: vertical; }

      select {
        min-height: 42px;
        appearance: none;
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%2365717d' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E");
        background-repeat: no-repeat;
        background-position: right 12px center;
        padding-right: 32px;
      }

      .tone-desc {
        font-size: 12px;
        color: var(--muted);
        margin-top: 5px;
        min-height: 18px;
      }

      .check-row {
        display: flex;
        align-items: center;
        gap: 9px;
        color: var(--ink);
        margin-top: 14px;
      }

      .check-row input { width: 18px; min-height: 18px; }

      .actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
        margin-top: 14px;
        margin-bottom: 4px;
      }

      .actions.single { grid-template-columns: 1fr; }

      button {
        min-height: 42px;
        border: 0;
        border-radius: 6px;
        background: var(--accent);
        color: #fff;
        font: inherit;
        font-weight: 650;
        cursor: pointer;
      }

      button.secondary { background: var(--accent-2); }
      button:disabled { opacity: 0.55; cursor: wait; }

      .divider {
        border: none;
        border-top: 1px solid var(--line);
        margin: 18px 0 14px;
      }

      dl {
        display: grid;
        grid-template-columns: 108px 1fr;
        gap: 10px;
        margin: 0;
        font-size: 14px;
      }

      dt { color: var(--muted); }
      dd { margin: 0; min-width: 0; word-break: break-word; }

      .article-link-row {
        margin-top: 6px;
        font-size: 13px;
      }

      .article-link-row a {
        color: var(--accent);
        text-decoration: none;
        word-break: break-all;
      }

      .article-link-row a:hover { text-decoration: underline; }

      pre {
        max-height: 320px;
        overflow: auto;
        background: #20251f;
        color: #e8eee6;
        border-radius: 8px;
        padding: 14px;
        font-size: 12px;
        line-height: 1.45;
      }

      .library { margin-top: 18px; }
      .library-title { color: var(--muted); font-size: 13px; margin-bottom: 8px; }
      .library-list { display: grid; gap: 8px; }

      .library-item {
        width: 100%;
        min-height: 0;
        padding: 9px;
        background: #eef2ed;
        color: var(--ink);
        border: 1px solid var(--line);
        text-align: left;
        font-size: 13px;
        font-weight: 650;
      }

      .library-item span,
      .empty-list {
        display: block;
        color: var(--muted);
        font-size: 12px;
        font-weight: 500;
        margin-top: 3px;
      }

      /* Friend prompt guide */
      details.guide {
        margin-top: 20px;
        border: 1px solid var(--line);
        border-radius: 8px;
        overflow: hidden;
      }

      details.guide summary {
        cursor: pointer;
        padding: 12px 14px;
        font-size: 13px;
        font-weight: 650;
        color: var(--accent);
        background: #f0f7f5;
        list-style: none;
        display: flex;
        align-items: center;
        gap: 8px;
        user-select: none;
      }

      details.guide summary::before {
        content: "▶";
        font-size: 10px;
        transition: transform 0.15s;
      }

      details[open].guide summary::before { transform: rotate(90deg); }

      .guide-body {
        padding: 14px;
        font-size: 13px;
        line-height: 1.6;
        background: #fff;
      }

      .guide-section {
        margin-bottom: 14px;
      }

      .guide-section:last-child { margin-bottom: 0; }

      .guide-section strong {
        display: block;
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--muted);
        margin-bottom: 4px;
      }

      .guide-section p {
        margin: 0 0 4px;
      }

      .guide-section em {
        color: var(--muted);
        font-style: normal;
      }

      @media (max-width: 900px) {
        main { grid-template-columns: 1fr; margin-top: 18px; }
        header { align-items: start; flex-direction: column; }
      }
    </style>
  </head>
  <body>
    <main>
      <header>
        <div>
          <h1>Anchor News Studio</h1>
          <p class="sub">Create HeyGen anchor videos with tone control, b-roll, and article CTA.</p>
        </div>
      </header>

      <section class="workspace">
        <div class="stage" id="stage">
          <div class="empty">Store a completed video to preview the local MP4.</div>
        </div>

        <dl>
          <dt>Status</dt>   <dd id="status">Not checked</dd>
          <dt>Duration</dt> <dd id="duration">-</dd>
          <dt>Local URL</dt><dd id="localUrl">-</dd>
          <dt>B-roll</dt>   <dd id="brollUrl">-</dd>
          <dt>Script</dt>   <dd id="scriptPreview" style="font-style:italic;color:var(--muted)">-</dd>
        </dl>

        <pre id="json">{}</pre>
      </section>

      <aside class="panel">
        <!-- ── PROMPT ─────────────────────────────── -->
        <label class="field-label" for="prompt">Segment brief</label>
        <textarea id="prompt" rows="5" spellcheck="true">Create a 30 second Anchor update about churn risk.</textarea>

        <!-- ── TONE ──────────────────────────────── -->
        <label class="field-label" for="tone">Tone</label>
        <select id="tone">
          <option value="standard">Standard Briefing — calm, executive-ready</option>
          <option value="breaking_news">Breaking News — dramatic, urgent, electric</option>
          <option value="sensational">Sensational Startup Drama — jaw-dropping, thrilling</option>
          <option value="war_room">Founder War Room — high-stakes insider debrief</option>
        </select>
        <div class="tone-desc" id="toneDesc"></div>

        <!-- ── OPTIONS ───────────────────────────── -->
        <label class="check-row">
          <input id="includeBroll" type="checkbox">
          <span>Generate Seedance b-roll</span>
        </label>

        <!-- ── CREATE ────────────────────────────── -->
        <div class="actions single" style="margin-top:14px;">
          <button id="create">Create + Auto Store</button>
        </div>

        <hr class="divider">

        <!-- ── CHECK / STORE ─────────────────────── -->
        <label class="field-label" for="videoId">HeyGen video ID</label>
        <input id="videoId" value="${escapeHtml(value)}" spellcheck="false">
        <div class="actions">
          <button id="check">Check Status</button>
          <button id="store" class="secondary">Store Local</button>
        </div>

        <!-- ── LIBRARY ────────────────────────────── -->
        <div class="library">
          <div class="library-title">Stored Videos</div>
          <div id="libraryList" class="library-list"></div>
        </div>

        <!-- ── FRIEND GUIDE ───────────────────────── -->
        <details class="guide">
          <summary>Prompt guide for friends</summary>
          <div class="guide-body">
            <p style="margin:0 0 12px;color:var(--muted);">Share this template with anyone generating news segments. Each field maps to a part of the script the anchor will deliver.</p>

            <div class="guide-section">
              <strong>1 — Topic (1 sentence)</strong>
              <p>What is this news about? State the thing that happened or changed.</p>
              <p><em>Example: "Anchor launched a new marketing signal layer for B2B startups."</em></p>
            </div>

            <div class="guide-section">
              <strong>2 — Hook (1 sentence)</strong>
              <p>The most surprising or dramatic fact. This is the opening line.</p>
              <p><em>Example: "60% of startup churn happens before the customer ever talks to sales."</em></p>
            </div>

            <div class="guide-section">
              <strong>3 — Stakes (1–2 sentences)</strong>
              <p>Why does this matter? Who loses if they miss it?</p>
              <p><em>Example: "For founders, missing this signal is the difference between a retained customer and a silent exit."</em></p>
            </div>

            <div class="guide-section">
              <strong>4 — Key Move (1–2 sentences)</strong>
              <p>What action was taken, or what should founders do right now?</p>
              <p><em>Example: "The team turned one behavioral signal into a campaign that pulled back 3 churning accounts in a single week."</em></p>
            </div>

            <div class="guide-section">
              <strong>5 — Close (1 sentence)</strong>
              <p>The memorable line that ends the segment. Make it quotable.</p>
              <p><em>Example: "In the race for retention, the founders who see the signal first win."</em></p>
            </div>


            <div class="guide-section" style="background:#f0f7f5;border-radius:6px;padding:10px;">
              <strong>Recommended tone per use case</strong>
              <p><b>Standard Briefing</b> — investor updates, partner briefings</p>
              <p><b>Breaking News</b> — product launches, milestone announcements</p>
              <p><b>Sensational</b> — social media, founder community posts</p>
              <p><b>War Room</b> — internal team rallies, urgency moments</p>
            </div>
          </div>
        </details>
      </aside>
    </main>

    <script>
      const TONE_DESCS = {
        standard: "Calm, credible, executive-ready. Good for briefings and partner updates.",
        breaking_news: "Dramatic and urgent. Opens with a shocking hook. Feels like live TV.",
        sensational: "High energy and theatrical. Built for social and founder community posts.",
        war_room: "Intense insider debrief. High stakes. Best for internal rallies or urgency moments."
      };

      const promptInput = document.querySelector("#prompt");
      const toneSelect = document.querySelector("#tone");
      const toneDesc = document.querySelector("#toneDesc");
      const includeBrollInput = document.querySelector("#includeBroll");
      const videoIdInput = document.querySelector("#videoId");
      const createButton = document.querySelector("#create");
      const checkButton = document.querySelector("#check");
      const storeButton = document.querySelector("#store");
      const statusEl = document.querySelector("#status");
      const durationEl = document.querySelector("#duration");
      const localUrlEl = document.querySelector("#localUrl");
      const brollUrlEl = document.querySelector("#brollUrl");
      const scriptPreviewEl = document.querySelector("#scriptPreview");
      const articleLinkRow = document.querySelector("#articleLinkRow");
      const jsonEl = document.querySelector("#json");
      const stage = document.querySelector("#stage");
      const libraryList = document.querySelector("#libraryList");
      let autoRefresh = null;

      toneSelect.addEventListener("change", updateToneDesc);
      updateToneDesc();

      createButton.addEventListener("click", () => createVideo());
      checkButton.addEventListener("click", () => checkStatus());
      storeButton.addEventListener("click", () => storeLocal());
      refreshLibrary();

      function updateToneDesc() {
        toneDesc.textContent = TONE_DESCS[toneSelect.value] || "";
      }

      async function createVideo() {
        await withBusy(createButton, async () => {
          const response = await fetch("/api/videos", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              prompt: promptInput.value.trim(),
              tone: toneSelect.value,
              includeBroll: includeBrollInput.checked
            })
          });
          const payload = await response.json();
          if (!response.ok) {
            throw new Error(payload.error || "Create failed");
          }

          videoIdInput.value = payload.job.video_id;
          render(payload);
          startAutoRefresh(payload.job.video_id);
          await refreshLibrary();
        });
      }

      async function checkStatus() {
        await withBusy(checkButton, async () => {
          const videoId = videoIdInput.value.trim();
          const response = await fetch("/api/status/" + encodeURIComponent(videoId));
          const payload = await response.json();
          render(payload);
          await refreshLibrary();
        });
      }

      async function storeLocal() {
        await withBusy(storeButton, async () => {
          const response = await fetch("/api/store", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ videoId: videoIdInput.value.trim() })
          });
          const payload = await response.json();
          render(payload);
          await refreshLibrary();
        });
      }

      async function refreshLibrary() {
        const response = await fetch("/api/videos");
        const payload = await response.json();
        const items = payload.stored || [];

        if (!items.length) {
          libraryList.innerHTML = '<div class="empty-list">No stored videos yet.</div>';
          return;
        }

        libraryList.innerHTML = items.map((item) => {
          const prompt = item.prompt || item.video_id;
          const tone = item.tone ? " · " + item.tone.replace("_", " ") : "";
          const duration = item.duration ? Number(item.duration).toFixed(1) + " sec" : item.status;
          return '<button class="library-item" data-video-id="' + escapeAttr(item.video_id) + '">' +
            escapeHtml(prompt.slice(0, 68)) +
            '<span>' + escapeHtml(duration + tone) + '</span>' +
          '</button>';
        }).join("");

        for (const button of libraryList.querySelectorAll(".library-item")) {
          button.addEventListener("click", () => {
            videoIdInput.value = button.dataset.videoId;
            checkStatus();
          });
        }
      }

      function startAutoRefresh(videoId) {
        if (autoRefresh) clearInterval(autoRefresh);

        autoRefresh = setInterval(async () => {
          const response = await fetch("/api/status/" + encodeURIComponent(videoId));
          const payload = await response.json();
          render(payload);
          await refreshLibrary();

          const avatarDone = payload.stored?.local_url || payload.job?.state === "stored" || payload.status?.data?.status === "failed";
          const brollState = payload.job?.broll?.state || payload.stored?.broll_state;
          const brollDone = !brollState || ["stored", "skipped", "failed", "not_requested"].includes(brollState);
          if (avatarDone && brollDone) {
            clearInterval(autoRefresh);
            autoRefresh = null;
          }
        }, 5000);
      }

      function render(payload) {
        jsonEl.textContent = JSON.stringify(payload, null, 2);
        const data = payload.status?.data || payload.status?.status?.data || {};
        const metadata = payload.metadata || payload.stored || payload.job?.metadata || null;
        const localUrl = metadata?.local_url;
        const brollUrl = payload.job?.broll?.local_url || metadata?.broll_local_url || null;
        statusEl.textContent = payload.job?.state || data.status || payload.reason || "Unknown";
        durationEl.textContent = (data.duration || metadata?.duration) ? Number(data.duration || metadata.duration).toFixed(1) + " sec" : "-";
        localUrlEl.textContent = localUrl || "-";
        brollUrlEl.textContent = brollUrl || payload.job?.broll?.state || metadata?.broll_state || "-";

        const script = payload.job?.script || metadata?.script || null;
        scriptPreviewEl.textContent = script ? script.slice(0, 120) + (script.length > 120 ? "…" : "") : "-";

        if (localUrl) {
          stage.innerHTML = '<video controls playsinline src="' + escapeAttr(localUrl) + '"></video>';
        }
      }

      async function withBusy(button, fn) {
        const buttons = [createButton, checkButton, storeButton];
        buttons.forEach((item) => item.disabled = true);
        try {
          await fn();
        } catch (error) {
          jsonEl.textContent = JSON.stringify({ error: error.message }, null, 2);
        } finally {
          buttons.forEach((item) => item.disabled = false);
        }
      }

      function escapeHtml(value) {
        return String(value || "")
          .replaceAll("&", "&amp;")
          .replaceAll("<", "&lt;")
          .replaceAll(">", "&gt;")
          .replaceAll('"', "&quot;");
      }

      function escapeAttr(value) {
        return escapeHtml(value).replaceAll("'", "&#39;");
      }
    </script>
  </body>
</html>`;
}

function sendHtml(res, html) {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(html);
}

function sendJson(res, payload, status = 200) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(`${JSON.stringify(payload, null, 2)}\n`);
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }

  if (!chunks.length) {
    return {};
  }

  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function contentType(path) {
  if (extname(path) === ".mp4") {
    return "video/mp4";
  }

  return "application/octet-stream";
}

function sendFile(req, res, path) {
  const size = statSync(path).size;
  const range = req.headers.range;
  const headers = {
    "Content-Type": contentType(path),
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=31536000, immutable"
  };

  if (!range) {
    res.writeHead(200, {
      ...headers,
      "Content-Length": size
    });

    if (req.method === "HEAD") {
      return res.end();
    }

    return createReadStream(path).pipe(res);
  }

  const match = range.match(/^bytes=(\d*)-(\d*)$/);
  if (!match) {
    res.writeHead(416, { "Content-Range": `bytes */${size}` });
    return res.end();
  }

  const start = match[1] ? Number(match[1]) : 0;
  const end = match[2] ? Number(match[2]) : size - 1;

  if (start >= size || end >= size || start > end) {
    res.writeHead(416, { "Content-Range": `bytes */${size}` });
    return res.end();
  }

  res.writeHead(206, {
    ...headers,
    "Content-Length": end - start + 1,
    "Content-Range": `bytes ${start}-${end}/${size}`
  });

  if (req.method === "HEAD") {
    return res.end();
  }

  return createReadStream(path, { start, end }).pipe(res);
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
