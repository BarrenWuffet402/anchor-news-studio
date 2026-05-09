const BROLL_TONE_HEADERS = {
  standard: [
    "Create cinematic b-roll for a modern business news segment.",
    "Do not include a presenter, avatar, readable text, logos, watermarks, subtitles, or UI labels.",
    "Show abstract product intelligence visuals: dashboards without legible text, customer workflow moments, market signal boards, data rooms, and editorial newsroom screens.",
    "Use restrained camera movement, clean lighting, realistic materials, and a premium SaaS/business-news tone.",
    "The footage should work under voiceover and be easy to cut into a talking-head segment."
  ].join(" "),

  breaking_news: [
    "Create fast-cut cinematic b-roll for a breaking startup news segment.",
    "No presenter, no readable text, no logos.",
    "Show: glowing analytics dashboards, founder war rooms, campaign launch screens, customer growth charts rising, newsroom-style data walls.",
    "High contrast lighting, rapid but controlled camera motion, intense editorial energy.",
    "The footage must feel like live breaking news coverage."
  ].join(" "),

  sensational: [
    "Create dramatic high-energy b-roll for a sensational startup news segment.",
    "No presenter, no readable text, no logos.",
    "Show: explosive data visualizations, packed boardroom close-ups, late-night office sprints, glowing monitors with shifting metrics, cinematic product reveal moments.",
    "Rapid cuts, dynamic camera angles, rich contrast, cinematic drama.",
    "The footage should feel like something is at stake and the world is watching."
  ].join(" "),

  war_room: [
    "Create intense war-room-style b-roll for a high-stakes startup intelligence segment.",
    "No presenter, no readable text, no logos.",
    "Show: dark war room interiors with glowing screens, urgent whiteboard sessions, founders in close conversation, data walls with shifting signals, dramatic city-at-night overlays.",
    "Low-key dramatic lighting, tight camera angles, slow purposeful movement.",
    "The footage should feel like a covert operation briefing."
  ].join(" ")
};

export function buildSeedanceBrollPrompt(userPrompt, { tone = "standard" } = {}) {
  const header = BROLL_TONE_HEADERS[tone] || BROLL_TONE_HEADERS.standard;
  return `${header}\n\nB-roll brief:\n${userPrompt}`;
}
