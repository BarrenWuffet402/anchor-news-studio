import Anthropic from "@anthropic-ai/sdk";
import { requireEnv } from "./env.js";

const TONE_SYSTEM_PROMPTS = {
  standard: `You are writing a spoken script for a polished business news anchor.
Write only the exact words the anchor will say out loud.
No stage directions, no markdown, no headers, no URLs.
Short clear sentences. Calm, credible, executive tone.
Structure: one strong opening line, two sentences of substance, one crisp close.`,

  breaking_news: `You are writing a spoken script for a high-energy breaking news anchor.
Write only the exact words the anchor will say out loud.
No stage directions, no markdown, no headers, no URLs.
Very short punchy sentences. Open with a shocking hook. Build urgency. End with a memorable line.
Speak like live television — urgent, credible, electric.`,

  sensational: `You are writing a spoken script for a sensational startup drama news anchor — Bloomberg meets Silicon Valley.
Write only the exact words the anchor will say out loud.
No stage directions, no markdown, no headers, no URLs.
Short dramatic sentences. Open jaw-dropping, build tension, close with a line that sticks.
High energy, credible but thrilling.`,

  war_room: `You are writing a spoken script for an intense insider briefing anchor — a war room debrief for founders who need to act now.
Write only the exact words the anchor will say out loud.
No stage directions, no markdown, no headers, no URLs.
Urgent, sharp. Open with the threat or opportunity. Lay out the critical move. Close with the decision that matters.`
};

export async function generateAnchorScript(userPrompt, { tone = "standard" } = {}) {
  const client = new Anthropic({ apiKey: requireEnv("ANTHROPIC_API_KEY") });
  const system = TONE_SYSTEM_PROMPTS[tone] || TONE_SYSTEM_PROMPTS.standard;

  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    system,
    messages: [{ role: "user", content: `Topic brief: ${userPrompt}` }]
  });

  return message.content[0].text.trim();
}
