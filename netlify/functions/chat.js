exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "Method not allowed" };
  if (!event.body || event.body.length > 5000000) return { statusCode: 413, body: "Too large" };
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { statusCode: 500, body: JSON.stringify({ error: { message: "ANTHROPIC_API_KEY не задан на сервере" } }) };
  let b;
  try { b = JSON.parse(event.body); } catch (e) { return { statusCode: 400, body: "Bad JSON" }; }
  // fast:true -> быстрая и дешёвая модель (для плана питания), иначе основная
  const model = b.fast
    ? (process.env.ANTHROPIC_FAST_MODEL || "claude-haiku-5-5")
    : (process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5");
  const maxTokens = Math.min(Math.max(+b.max_tokens || 1000, 100), 3000);
  const messages = (b.contents || []).slice(-10).map(m => ({
    role: m.role === "model" ? "assistant" : "user",
    content: (m.parts || []).map(p => p.inline_data
      ? { type: "image", source: { type: "base64", media_type: p.inline_data.mime_type, data: p.inline_data.data } }
      : { type: "text", text: p.text || " " })
  }));
  while (messages.length && messages[0].role === "assistant") messages.shift();
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model, max_tokens: maxTokens, messages })
  });
  const j = await r.json();
  const H = { "Content-Type": "application/json" };
  if (!r.ok) return { statusCode: r.status, headers: H, body: JSON.stringify({ error: { message: (j.error && j.error.message) || "Ошибка API" } }) };
  const text = (j.content || []).filter(c => c.type === "text").map(c => c.text).join("");
  return { statusCode: 200, headers: H, body: JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }) };
};
