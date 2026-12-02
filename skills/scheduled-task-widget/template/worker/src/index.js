// Claude Daily Brief: stores the cards your Claude scheduled tasks post when they finish, and
// serves them to an iPhone widget (Scriptable) and a full-screen board page.
// MIT licence. https://github.com/Kkkkkkkeith10/claude-daily-brief
//
//   POST /api/run                     Bearer WRITE_KEY   body: one card (JSON)
//   GET  /api/board                   Bearer READ_KEY or ?k=READ_KEY
//   GET  /?k=READ_KEY                 the board page (tap target of the widget)
//   GET  /install?k=READ_KEY          install page for the widget
//   GET  /widget.js?k=READ_KEY        the Scriptable script, ready to paste
//   GET  /Daily-brief.scriptable?k=   the same script as a Scriptable import file
import PAGE from "./board.html";
import WIDGET from "./widget.txt";
import INSTALL from "./install.html";

const KEEP_DAYS = 60;
const RUN_ID = /^\d{4}-\d{2}-\d{2}_[a-z0-9-]{1,60}$/;
const KINDS = ["action", "warning", "waiting", "done"];

const sec = {
  "cache-control": "no-store",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
};
const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...sec, "content-type": "application/json; charset=utf-8" } });
const text = (s, type, extra = {}) => new Response(s, { headers: { ...sec, "content-type": type, ...extra } });
const notFound = () => new Response("Not found", { status: 404, headers: sec });

function same(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || !a || !b) return false;
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  if (x.length !== y.length) return false;
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}
const bearer = (req) => {
  const h = req.headers.get("authorization") || "";
  return h.startsWith("Bearer ") ? h.slice(7).trim() : "";
};

const str = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : typeof v === "number" && isFinite(v) ? String(v) : "");
const pct = (v) => (v == null || v === "" || !isFinite(+v) ? undefined : Math.max(0, Math.min(100, Math.round(+v))));
const link = (v) => (typeof v === "string" && v.startsWith("https://") ? v.slice(0, 600) : undefined);

function clean(c) {
  if (!c || typeof c !== "object" || Array.isArray(c)) throw new Error("body must be one JSON object");
  const date = str(c.date, 10), taskId = str(c.taskId, 60);
  const id = `${date}_${taskId}`;
  if (!RUN_ID.test(id)) throw new Error("need date (YYYY-MM-DD) and taskId (a-z, 0-9, -)");
  const out = {
    id, taskId, date,
    task: str(c.task, 60) || taskId,
    order: isFinite(+c.order) && c.order !== null && c.order !== "" ? +c.order : undefined,
    ranAt: str(c.ranAt, 30) || new Date().toISOString(),
    duration: str(c.duration, 20),
    status: c.status === "failed" ? "failed" : "ok",
    headline: str(c.headline, 300),
    stats: (Array.isArray(c.stats) ? c.stats : []).slice(0, 2).map((s) => ({
      label: str(s?.label, 40), value: str(s?.value, 12), sub: str(s?.sub, 80),
    })),
    items: (Array.isArray(c.items) ? c.items : []).slice(0, 20).filter((i) => i && typeof i === "object").map((i) => ({
      title: str(i.title, 140), source: str(i.source, 60), why: str(i.why, 180),
      status: KINDS.includes(i.status) ? i.status : "done", link: link(i.link),
    })),
  };
  if (c.usage && typeof c.usage === "object") {
    const u = c.usage;
    out.usage = {
      fiveHourPct: pct(u.fiveHourPct), weeklyPct: pct(u.weeklyPct),
      modelPct: pct(u.modelPct), modelLabel: str(u.modelLabel, 40),
      fiveHourResets: str(u.fiveHourResets, 60), weeklyResets: str(u.weeklyResets, 60),
      checkedAt: str(u.checkedAt, 30) || out.ranAt,
    };
  }
  return out;
}

async function board(env) {
  const keys = [];
  let cursor;
  do {
    const page = await env.BOARD.list({ prefix: "run:", cursor });
    keys.push(...page.keys.map((k) => k.name));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  keys.sort();
  const recent = keys.slice(-40);
  const runs = (await Promise.all(recent.map((k) => env.BOARD.get(k, "json")))).filter(Boolean);
  const usage = await env.BOARD.get("usage", "json");
  return { runs: runs.reverse(), usage, now: new Date().toISOString() };
}

function fill(tpl, origin, key) {
  return tpl.replaceAll("__BOARD_URL__", origin).replaceAll("__READ_KEY__", key);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;
    if (!env.WRITE_KEY || !env.READ_KEY) return json({ error: "keys not set yet: run setup.sh" }, 503);

    if (path === "/api/run") {
      if (req.method !== "POST") return json({ error: "POST only" }, 405);
      if (!same(bearer(req), env.WRITE_KEY)) return json({ error: "wrong write key" }, 401);
      let card;
      try {
        if ((+req.headers.get("content-length") || 0) > 64000) throw new Error("card too big");
        card = clean(await req.json());
      } catch (e) {
        return json({ error: String(e.message || e) }, 400);
      }
      await env.BOARD.put(`run:${card.id}`, JSON.stringify(card), { expirationTtl: KEEP_DAYS * 86400 });
      if (card.usage) {
        const old = await env.BOARD.get("usage", "json");
        if (!old || String(old.checkedAt) <= String(card.usage.checkedAt)) await env.BOARD.put("usage", JSON.stringify(card.usage));
      }
      return json({ ok: true, id: card.id, items: card.items.length });
    }

    const key = url.searchParams.get("k") || bearer(req);
    if (!same(key, env.READ_KEY)) return notFound();

    if (path === "/api/board") return json(await board(env));
    if (path === "/") return text(PAGE, "text/html; charset=utf-8");
    if (path === "/widget.js") return text(fill(WIDGET, url.origin, key), "text/plain; charset=utf-8");
    if (path === "/Daily-brief.scriptable") {
      const file = {
        always_run_in_app: false,
        icon: { color: "deep-green", glyph: "sun" },
        name: "Daily brief",
        script: fill(WIDGET, url.origin, key),
        share_sheet_inputs: [],
      };
      return text(JSON.stringify(file), "application/octet-stream", {
        "content-disposition": 'attachment; filename="Daily brief.scriptable"',
      });
    }
    if (path === "/install") {
      const script = JSON.stringify(fill(WIDGET, url.origin, key)).replaceAll("<", "\\u003c");
      return text(INSTALL.replace("__SCRIPT_JSON__", () => script).replaceAll("__READ_KEY__", encodeURIComponent(key)), "text/html; charset=utf-8");
    }
    return notFound();
  },
};
