exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "Method not allowed" };
  if (!event.body || event.body.length > 5000000) return { statusCode: 413, body: "Too large" };
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash";
  if (!key) return { statusCode: 500, body: JSON.stringify({ error: { message: "GEMINI_API_KEY не задан на сервере" } }) };
  const r = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent",
    { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: event.body }
  );
  return { statusCode: r.status, headers: { "Content-Type": "application/json" }, body: await r.text() };
};
