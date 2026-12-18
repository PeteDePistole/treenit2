// Supabase Edge Function "coach" for the Treenit app on GitHub Pages.
// Forwards the coach request to a free, open-weight model on Groq (OpenAI-compatible API)
// and streams the answer back as server-sent events.
//
// Secrets (Supabase → Edge Functions → Secrets):
//   GROQ_API_KEY  required, from https://console.groq.com/keys
//   GROQ_MODEL    optional, default below (any open model Groq serves)
//
// Keep "Verify JWT" on: only signed-in users of the app can call this, so nobody else
// can spend the free quota. The API key never leaves the server.

const DEFAULT_MODEL = 'llama-3.3-70b-versatile';
const ORIGIN = 'https://petedepistole.github.io';
const CORS = {
  'Access-Control-Allow-Origin': ORIGIN,
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
};
const MAX_CHARS = 40000; // the app sends ~10k characters; refuse anything far bigger

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const key = Deno.env.get('GROQ_API_KEY');
  if (!key) return json({ error: 'no_key' }, 500);

  let body: { system?: unknown; prompt?: unknown };
  try { body = await req.json(); } catch { return json({ error: 'bad_json' }, 400); }
  const system = typeof body.system === 'string' ? body.system : '';
  const prompt = typeof body.prompt === 'string' ? body.prompt : '';
  if (!prompt || system.length + prompt.length > MAX_CHARS) return json({ error: 'bad_prompt' }, 400);

  const upstream = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: Deno.env.get('GROQ_MODEL') || DEFAULT_MODEL,
      messages: [
        ...(system ? [{ role: 'system', content: system }] : []),
        { role: 'user', content: prompt },
      ],
      stream: true,
      temperature: 0.6,
      max_tokens: 700,
    }),
  });

  if (!upstream.ok || !upstream.body) {
    const detail = (await upstream.text().catch(() => '')).slice(0, 300);
    return json({ error: 'upstream', status: upstream.status, detail }, upstream.status === 429 ? 429 : 502);
  }
  return new Response(upstream.body, {
    headers: { ...CORS, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
  });
});
