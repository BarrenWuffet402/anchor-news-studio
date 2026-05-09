export async function requestJson(url, options) {
  const response = await fetch(url, options);
  const text = await response.text();
  const body = parseJson(text);

  if (!response.ok) {
    const detail = typeof body === "object" ? JSON.stringify(body) : text;
    throw new Error(`Request failed ${response.status} ${response.statusText}: ${detail}`);
  }

  return body;
}

function parseJson(text) {
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
