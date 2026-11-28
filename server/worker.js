/* Plus One Classroom – private server (Cloudflare Worker)
 *
 * Keeps the Claude and ElevenLabs API keys secret, lets in only the Google accounts
 * you approve, and stores the shared learning record and the NCERT book pack.
 *
 * Settings (Cloudflare → your Worker → Settings → Variables and Secrets):
 *   ANTHROPIC_API_KEY   secret  – Claude API key (sk-ant-...)
 *   ELEVENLABS_API_KEY  secret  – ElevenLabs API key (optional, for custom voices)
 *   SESSION_SECRET      secret  – any long random text (at least 32 characters)
 *   GOOGLE_CLIENT_ID    text    – OAuth client ID from Google Cloud (…apps.googleusercontent.com)
 *   ALLOWED_EMAILS      text    – Gmail addresses allowed to use the portal, comma-separated
 *   ADMIN_EMAILS        text    – addresses allowed to upload the book pack (usually yours)
 *   ALLOWED_ORIGIN      text    – the portal address, e.g. https://syamkpa.github.io
 * Binding: a KV namespace bound with the variable name MEM.
 */

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const ELEVEN_URL = "https://api.elevenlabs.io/v1/text-to-speech/";
const SESSION_DAYS = 30;
const MAX_TOKENS = 4000;

const enc = new TextEncoder();
const listOf = s => String(s || "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
const isAllowed = (env, email) => listOf(env.ALLOWED_EMAILS).includes(email);
const isAdmin = (env, email) => listOf(env.ADMIN_EMAILS).includes(email);

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const origins = String(env.ALLOWED_ORIGIN || "").split(",").map(s => s.trim().replace(/\/+$/, "")).filter(Boolean);
    const cors = {
      "Access-Control-Allow-Origin": origins.includes(origin) ? origin : (origins[0] || "*"),
      "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin"
    };
    const json = (obj, status = 200) =>
      new Response(JSON.stringify(obj), { status, headers: { ...cors, "content-type": "application/json" } });

    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    try {
      if (origin && origins.length && !origins.includes(origin)) return json({ error: "This site is not allowed to use the classroom server." }, 403);
      if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) return json({ error: "Server setup: SESSION_SECRET must be at least 32 characters." }, 500);
      const path = new URL(req.url).pathname.replace(/\/+$/, "") || "/";

      if (path === "/" ) return json({ ok: true, service: "Plus One Classroom server" });
      if (path === "/auth" && req.method === "POST") return await signIn(req, env, json);

      const user = await readSession(req, env);
      if (!user) return json({ error: "Please sign in again.", code: "auth" }, 401);

      if (path === "/me") return json({ email: user.email, admin: isAdmin(env, user.email) });
      if (path === "/claude" && req.method === "POST") return await claude(req, env, cors, json);
      if (path === "/tts" && req.method === "POST") return await tts(req, env, cors, json);

      if (path === "/memory" && req.method === "GET")
        return new Response((await env.MEM.get("memory")) || "{}", { headers: { ...cors, "content-type": "application/json" } });
      if (path === "/memory" && req.method === "PUT") {
        const text = await req.text();
        if (text.length > 3_000_000) return json({ error: "Memory is too large." }, 413);
        const data = JSON.parse(text);
        if (typeof data !== "object" || Array.isArray(data)) return json({ error: "Bad memory data." }, 400);
        await env.MEM.put("memory", text);
        return json({ ok: true });
      }

      if (path === "/books" && req.method === "GET") {
        const books = await env.MEM.get("books");
        return books ? new Response(books, { headers: { ...cors, "content-type": "application/json" } })
                     : json({ error: "The book pack has not been uploaded yet." }, 404);
      }
      if (path === "/books" && req.method === "PUT") {
        if (!isAdmin(env, user.email)) return json({ error: "Only the admin can upload the book pack." }, 403);
        const text = await req.text();
        const data = JSON.parse(text);
        if (data.format !== "plusone-books-v1" || !data.subjects) return json({ error: "That is not the Plus One book pack." }, 400);
        await env.MEM.put("books", text);
        return json({ ok: true });
      }
      return json({ error: "Not found." }, 404);
    } catch (e) {
      return json({ error: "Server error: " + (e && e.message ? e.message : String(e)) }, 500);
    }
  }
};

/* ---------- Google sign-in → 30-day session ---------- */
async function signIn(req, env, json) {
  const { credential } = await req.json().catch(() => ({}));
  if (!credential) return json({ error: "Missing Google sign-in." }, 400);
  const r = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(credential));
  if (!r.ok) return json({ error: "Google sign-in could not be verified. Please try again." }, 401);
  const t = await r.json();
  const email = String(t.email || "").toLowerCase();
  if (!env.GOOGLE_CLIENT_ID || t.aud !== env.GOOGLE_CLIENT_ID) return json({ error: "This Google sign-in is for a different app." }, 401);
  if (!["accounts.google.com", "https://accounts.google.com"].includes(t.iss)) return json({ error: "Unknown sign-in issuer." }, 401);
  if (String(t.email_verified) !== "true") return json({ error: "This Google account's email is not verified." }, 401);
  if (Number(t.exp) * 1000 < Date.now()) return json({ error: "The Google sign-in has expired. Please try again." }, 401);
  if (!isAllowed(env, email)) return json({ error: `${email} is not allowed to use this classroom. Ask the admin to add it.` }, 403);
  const exp = Date.now() + SESSION_DAYS * 86400000;
  const token = await signToken(env, { email, exp });
  return json({ token, email, name: t.name || "", picture: t.picture || "", exp, admin: isAdmin(env, email) });
}

const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = s => atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
const hmacKey = env => crypto.subtle.importKey("raw", enc.encode(env.SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);

async function signToken(env, payload) {
  const body = b64url(enc.encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(env), enc.encode(body));
  return body + "." + b64url(sig);
}
async function readSession(req, env) {
  const h = req.headers.get("Authorization") || "";
  const token = h.startsWith("Bearer ") ? h.slice(7).trim() : "";
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  let ok = false;
  try {
    const sigBytes = Uint8Array.from(fromB64url(sig), c => c.charCodeAt(0));
    ok = await crypto.subtle.verify("HMAC", await hmacKey(env), sigBytes, enc.encode(body));
  } catch { return null; }
  if (!ok) return null;
  let data; try { data = JSON.parse(fromB64url(body)); } catch { return null; }
  if (!data.exp || data.exp < Date.now() || !isAllowed(env, data.email)) return null;   // removing an email locks it out
  return data;
}

/* ---------- Claude ---------- */
async function claude(req, env, cors, json) {
  if (!env.ANTHROPIC_API_KEY) return json({ error: { message: "Server setup: ANTHROPIC_API_KEY is missing." } }, 500);
  const b = await req.json();
  const body = {
    model: /^claude-[a-z0-9.-]+$/.test(b.model || "") ? b.model : "claude-sonnet-5-5",
    max_tokens: Math.max(1, Math.min(Number(b.max_tokens) || 1000, MAX_TOKENS)),
    system: b.system,
    messages: b.messages,
    stream: b.stream === true                     // streamed replies: the teacher starts talking sooner
  };
  const r = await fetch(ANTHROPIC_URL, {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
    body: JSON.stringify(body)
  });
  if (r.status === 401 || r.status === 403)
    return json({ error: { message: "The Claude API key on the server was refused. Check ANTHROPIC_API_KEY in Cloudflare." } }, 502);
  return new Response(r.body, { status: r.status, headers: { ...cors,
    "content-type": r.headers.get("content-type") || "application/json", "cache-control": "no-cache" } });
}

/* ---------- ElevenLabs voice ---------- */
async function tts(req, env, cors, json) {
  if (!env.ELEVENLABS_API_KEY) return json({ detail: { message: "ElevenLabs is not set up on the server." } }, 503);
  const b = await req.json();
  if (!/^[A-Za-z0-9]{10,40}$/.test(b.voice_id || "")) return json({ detail: { message: "Bad voice ID." } }, 400);
  const r = await fetch(ELEVEN_URL + b.voice_id + "?output_format=mp3_44100_128", {
    method: "POST",
    headers: { "xi-api-key": env.ELEVENLABS_API_KEY, "content-type": "application/json", "accept": "audio/mpeg" },
    body: JSON.stringify({ text: String(b.text || "").slice(0, 5000), model_id: b.model_id || "eleven_multilingual_v2", voice_settings: b.voice_settings })
  });
  if (!r.ok) {
    let detail = ""; try { const j = await r.json(); detail = (j.detail && (j.detail.message || j.detail.status)) || ""; } catch {}
    return json({ detail: { message: `ElevenLabs refused the request (${r.status}${detail ? ": " + detail : ""}). Check ELEVENLABS_API_KEY in Cloudflare.` } }, 502);
  }
  return new Response(r.body, { status: r.status, headers: { ...cors, "content-type": r.headers.get("content-type") || "audio/mpeg" } });
}
