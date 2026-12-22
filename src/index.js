// Chess Puzzles: Mate in 2, 3, 4 - Telegram bot + touch board (Mini App) for Cloudflare Workers.
// Needs one secret in the Cloudflare dashboard (Settings > Variables and secrets):  TELEGRAM_TOKEN
// Never write the token in these files. After deploying, open  https://<your-worker-address>/setup  once.
// Many of the positions come from the Lichess puzzle database (CC0). Piece drawings by Colin M.L. Burnett.
import { COUNT, PER_BLOCK, DATA } from "./puzzles.js";
import APP from "./app.html";

const LEVELS = [2, 3, 4];
const label = n => "Mate in " + n;
const TOTAL = LEVELS.reduce((a, n) => a + COUNT[n], 0).toLocaleString("en-US");

// ---------- puzzles ----------
async function getPuzzle(n, id) {
  if (!DATA[n] || !Number.isInteger(id) || id < 0 || id >= COUNT[n]) return null;
  const raw = Uint8Array.from(atob(DATA[n][Math.floor(id / PER_BLOCK)]), c => c.charCodeAt(0));
  const txt = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate"))).text();
  const [fen, ...steps] = txt.split("\n")[id % PER_BLOCK].split("|");
  return { n, id, fen, steps: steps.map(s => { const [, , m, r] = s.split(";"); return { m, r }; }) };
}

// ---------- each person's progress ----------
export class Player {
  constructor(state) {
    this.sql = state.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS solved (level INTEGER, id INTEGER, hint INTEGER, at INTEGER, PRIMARY KEY (level, id))");
    this.sql.exec("CREATE TABLE IF NOT EXISTS hints (level INTEGER, id INTEGER, PRIMARY KEY (level, id))");
  }
  async fetch(req) {
    const { op, n, id, count, not, at, skip } = await req.json(), q = (...a) => this.sql.exec(...a).toArray();
    let pick;
    if (op === "pick") {                      // random puzzle this person has not solved yet
      const done = new Set(q("SELECT id FROM solved WHERE level = ?", n).map(x => x.id)), free = [];
      for (let i = 0; i < count; i++) if (!done.has(i) && i !== not) free.push(i);
      pick = free.length ? free[Math.floor(Math.random() * free.length)] : Math.floor(Math.random() * count);
    }
    if (op === "hint") q("INSERT OR IGNORE INTO hints VALUES (?, ?)", n, id);
    if (op === "solve") {
      const used = q("SELECT 1 FROM hints WHERE level = ? AND id = ?", n, id).length;
      q("INSERT OR IGNORE INTO solved VALUES (?, ?, ?, ?)", n, id, used, Date.now());
    }
    if (op === "past") {                      // the solved list, oldest first; at = -1 means the newest
      const all = q("SELECT level, id FROM solved ORDER BY at, rowid");
      let i = at < 0 ? all.length - 1 : Math.min(at, all.length - 1);
      if (at < 0 && skip && i >= 0 && all[i].level === skip.n && all[i].id === skip.id) i--;
      pick = i < 0 ? null : { at: i, n: all[i].level, id: all[i].id };
    }
    const levels = {};
    let total = 0, noHint = 0;
    for (const x of q("SELECT level, COUNT(*) c, SUM(1 - hint) h FROM solved GROUP BY level")) { levels[x.level] = x.c; total += x.c; noHint += x.h; }
    return Response.json({ id: pick, levels, total, noHint });
  }
}
async function player(env, userId, body) {
  if (!userId || !env.PLAYERS) return null;
  try {
    const stub = env.PLAYERS.get(env.PLAYERS.idFromName(String(userId)));
    return await (await stub.fetch("https://player/", { method: "POST", body: JSON.stringify(body) })).json();
  } catch (e) { console.log("progress error", e && e.message); return null; }
}
const puzzles = k => `${k.toLocaleString("en-US")} puzzle${k === 1 ? "" : "s"}`;
function progressText(user, s) {
  if (!s) return "Progress is not available right now. Please try again later.";
  if (!s.total) return "📊 You haven't finished a puzzle yet. Pick a level to start!";
  return `📊 ${user.first_name}'s journey\n\n🏆 Solved: ${puzzles(s.total)}\n💪 Without a hint: ${s.noHint}\n\n`
    + LEVELS.map(n => `${label(n)}: ${s.levels[n] || 0} of ${COUNT[n].toLocaleString("en-US")}`).join("\n");
}

// ---------- who is playing: Telegram signs this, so nobody can pretend to be someone else ----------
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
async function hmac(key, text) {
  const k = await crypto.subtle.importKey("raw", typeof key === "string" ? enc.encode(key) : key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", k, enc.encode(text));
}
async function whoIs(env, init) {
  if (!init || typeof init !== "string" || init.length > 4096) return null;
  const p = new URLSearchParams(init), hash = p.get("hash");
  p.delete("hash");
  const text = [...p].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  if (hex(await hmac(await hmac("WebAppData", env.TELEGRAM_TOKEN.trim()), text)) !== hash) return null;
  if (Date.now() / 1000 - Number(p.get("auth_date")) > 3 * 86400) return null;
  try { return JSON.parse(p.get("user")).id; } catch { return null; }
}
async function api(env, path, body) {
  const n = Number(body.n), id = Number(body.id);
  if (!LEVELS.includes(n)) return new Response("bad level", { status: 400 });
  const user = await whoIs(env, body.init);
  if (path === "next") {
    const s = await player(env, user, { op: "pick", n, count: COUNT[n], not: Number(body.not) });
    const pick = s ? s.id : Math.floor(Math.random() * COUNT[n]);
    return Response.json({ ...await getPuzzle(n, pick), stats: s });
  }
  if (path === "past") {
    const s = await player(env, user, { op: "past", at: Number.isInteger(body.at) ? body.at : -1, skip: body.skip });
    if (user && !s) return new Response("not available", { status: 503 });
    return Response.json(s && s.id ? { ...await getPuzzle(s.id.n, s.id.id), at: s.id.at, stats: s } : { none: true });
  }
  if (!Number.isInteger(id) || id < 0 || id >= COUNT[n]) return new Response("bad puzzle", { status: 400 });
  if (path === "hint") return Response.json({ stats: await player(env, user, { op: "hint", n, id }) });
  if (path === "solve") {
    if (body.hint) await player(env, user, { op: "hint", n, id });
    const stats = await player(env, user, { op: "solve", n, id });
    if (user && !stats) return new Response("not saved", { status: 503 });
    return Response.json({ stats });
  }
  return new Response("not found", { status: 404 });
}

// ---------- Telegram chat ----------
async function tg(env, method, body) {
  const r = await fetch(`${env.TG_API || "https://api.telegram.org"}/bot${env.TELEGRAM_TOKEN.trim()}/${method}`, {
    method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" }
  });
  const j = await r.json();
  if (!j.ok) console.log(method, j.description);
  return j;
}
let botName;
async function playButtons(env, origin, priv, only) {
  const levels = only ? [only] : LEVELS, text = n => (only ? "♟ Play: " : "") + label(n);
  if (priv) return { inline_keyboard: [levels.map(n => ({ text: text(n), web_app: { url: `${origin}/play?n=${n}` } }))] };
  // Telegram only opens the board from a private chat, so group buttons lead there.
  botName = botName || (await tg(env, "getMe", {})).result.username;
  return { inline_keyboard: [levels.map(n => ({ text: text(n), url: `https://t.me/${botName}?start=mate${n}` }))] };
}
async function onMessage(env, msg, origin) {
  const t = (msg.text || "").trim(), priv = msg.chat.type === "private";
  const to = { chat_id: msg.chat.id, ...(msg.is_topic_message && msg.message_thread_id ? { message_thread_id: msg.message_thread_id } : {}) };
  if (/^\/progress(@\w+)?$/i.test(t) || t === "📊 My progress")
    return tg(env, "sendMessage", { ...to, text: progressText(msg.from || {}, await player(env, msg.from && msg.from.id, { op: "stats" })) });
  const m = t.match(/^\/mate([234])(@\w+)?$/i) || t.match(/^\/start mate([234])$/i) || t.match(/^mate in ([234])$/i);
  if (m) {
    if (priv) await clearOldButtons(env, to);
    return tg(env, "sendMessage", { ...to, text: `${label(m[1])}: tap to open the board.`, reply_markup: await playButtons(env, origin, priv, +m[1]) });
  }
  if (!/^\/(start|help|puzzle)(@\w+)?(\s|$)/i.test(t) && !(priv && t)) return;
  if (priv) await clearOldButtons(env, to);
  return tg(env, "sendMessage", {
    ...to, reply_markup: await playButtons(env, origin, priv),
    text: `♟ Welcome! Solve ${TOTAL} checkmate puzzles on a real board.\n\nTap or drag the pieces to play your move. Stuck? Tap 💡 Hint to see the answer. Tap ‹ Previous to look back at puzzles you have solved.\n\nSend /progress to see how many you have solved.\n\nWhat do you want to solve?`
  });
}
// The first version of the bot left three buttons under the typing box. This takes them away.
async function clearOldButtons(env, to) {
  const r = await tg(env, "sendMessage", { ...to, text: "♟", disable_notification: true, reply_markup: { remove_keyboard: true } });
  if (r.ok) await tg(env, "deleteMessage", { chat_id: to.chat_id, message_id: r.result.message_id });
}
async function onButton(env, q, origin) {                // buttons on puzzles sent by the first version
  await tg(env, "answerCallbackQuery", { callback_query_id: q.id, text: "New: you can now play on a real board!" });
  if (!q.message) return;
  const n = +q.data.split(":")[1], priv = q.message.chat.type === "private";
  return tg(env, "sendMessage", { chat_id: q.message.chat.id, text: "Puzzles now open on a real board you can touch.", reply_markup: await playButtons(env, origin, priv, LEVELS.includes(n) ? n : 0) });
}

// ---------- web entry ----------
const secretFor = async env => hex(await crypto.subtle.digest("SHA-256", enc.encode("hook:" + env.TELEGRAM_TOKEN.trim())));
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const page = t => new Response(t, { headers: { "content-type": "text/plain; charset=utf-8" } });
    if (url.pathname === "/play") return new Response(APP, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
    if (!env.TELEGRAM_TOKEN) return page("Almost there: add a secret named TELEGRAM_TOKEN in this Worker's Settings, then open /setup again.");
    if (url.pathname.startsWith("/api/") && req.method === "POST") {
      let body; try { body = await req.json(); } catch { return new Response("bad request", { status: 400 }); }
      return api(env, url.pathname.slice(5), body || {});
    }
    if (url.pathname === "/setup") {
      const r = await tg(env, "setWebhook", { url: url.origin + "/hook", secret_token: await secretFor(env), allowed_updates: ["message", "callback_query"] });
      if (!r.ok) return page("Telegram said: " + r.description + "\n\nCheck that TELEGRAM_TOKEN is exactly what BotFather gave you.");
      await tg(env, "setMyCommands", { commands: [{ command: "start", description: "Choose a puzzle level" }, ...LEVELS.map(n => ({ command: "mate" + n, description: label(n) + " puzzles" })), { command: "progress", description: "How many puzzles you have solved" }] });
      const menu = await tg(env, "setChatMenuButton", { menu_button: { type: "web_app", text: "Play", web_app: { url: url.origin + "/play" } } });
      const me = await tg(env, "getMe", {});
      return page(`Done! Your bot is live: https://t.me/${me.result.username}${menu.ok ? "" : "\nThe Play button could not be added: " + menu.description}`);
    }
    if (url.pathname === "/hook" && req.method === "POST") {
      if (req.headers.get("x-telegram-bot-api-secret-token") !== await secretFor(env)) return new Response("no", { status: 403 });
      const u = await req.json();
      const job = u.callback_query ? onButton(env, u.callback_query, url.origin) : u.message ? onMessage(env, u.message, url.origin) : null;
      if (job) ctx.waitUntil(job.catch(e => console.log("error", e && e.stack)));
      return new Response("ok");
    }
    return page("Chess puzzle bot is running. Open /setup once to connect it to Telegram.");
  }
};
