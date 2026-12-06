// alexshop-telegram — Telegram webhook receiver for @AlexShop202_bot.
// Deployed as its OWN Worker (separate from the Alex Shop site worker).
// Every POST must carry Telegram's X-Telegram-Bot-Api-Secret-Token header.
//
// To change what the bot says: edit REPLY below (or set a REPLY_TEXT secret,
// which wins over REPLY without a redeploy).

const REPLY =
  'أهلاً بيك في أليكس شوب 👋\nاستلمنا رسالتك وهنرد عليك في أقرب وقت.';

const API = 'https://api.telegram.org';
const MAX_LOG = 20;

// Best-effort in-memory log of recent updates (per isolate), readable at GET /log?k=<secret>.
const LOG = [];

const json = (o, status = 200) =>
  new Response(JSON.stringify(o), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });

async function tg(token, method, body) {
  const started = Date.now();
  try {
    const r = await fetch(`${API}/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await r.json().catch(() => null);
    return { ok: r.ok && data && data.ok === true, status: r.status, data, ms: Date.now() - started };
  } catch (e) {
    return { ok: false, status: 0, data: null, ms: Date.now() - started, error: String(e) };
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const secret =
      req.headers.get('x-telegram-bot-api-secret-token') ||
      url.searchParams.get('k') ||
      '';
    const expected = env.TELEGRAM_WEBHOOK_SECRET || '';

    // health check (no secret needed, reveals nothing)
    if (req.method === 'GET' && url.pathname === '/') {
      return json({ ok: true, service: 'alexshop-telegram' });
    }

    // read back the last few updates, for whoever runs the bot
    if (req.method === 'GET' && url.pathname === '/log') {
      if (!expected || secret !== expected) return json({ ok: false, error: 'forbidden' }, 403);
      let stored = [];
      if (env.LOG) {
        try {
          const list = await env.LOG.list({ prefix: 'u:', limit: 1000 });
          const keys = list.keys.map((k) => k.name).sort().slice(-MAX_LOG);
          stored = (await Promise.all(keys.map((k) => env.LOG.get(k)))).filter(Boolean);
        } catch (e) {
          stored = [];
        }
      }
      return json({ ok: true, memory_count: LOG.length, stored_count: stored.length, log: LOG, stored });
    }

    if (req.method !== 'POST') return json({ ok: false, error: 'method not allowed' }, 405);

    // Telegram is the only caller allowed to post updates
    if (!expected || secret !== expected) return json({ ok: false, error: 'forbidden' }, 403);

    let update;
    try {
      update = await req.json();
    } catch {
      return json({ ok: false, error: 'bad json' }, 400);
    }

    const msg = update.message || update.edited_message || null;
    if (!msg || !msg.chat || typeof msg.chat.id !== 'number') {
      return json({ ok: true, ignored: true });
    }

    const receivedAt = Date.now();
    const text = typeof msg.text === 'string' ? msg.text.slice(0, 1000) : '';

    const sent = await tg(env.TELEGRAM_BOT_TOKEN, 'sendMessage', {
      chat_id: msg.chat.id,
      text: env.REPLY_TEXT || REPLY,
      reply_parameters: { message_id: msg.message_id, allow_sending_without_reply: true },
    });

    const entry = ({
      received_at: new Date(receivedAt).toISOString(),
      telegram_sent_at: msg.date ? new Date(msg.date * 1000).toISOString() : null,
      chat_id: msg.chat.id,
      from: (msg.from && (msg.from.first_name || msg.from.username)) || null,
      text,
      replied: sent.ok,
      tg_status: sent.status,
      tg_ms: sent.ms,
      error: sent.ok ? null : (sent.data && sent.data.description) || sent.error || null,
    });
    LOG.push(entry);
    if (LOG.length > MAX_LOG) LOG.shift();
    console.log('update', JSON.stringify(entry));
    if (env.LOG) {
      try {
        await env.LOG.put('u:' + String(receivedAt).padStart(15, '0') + ':' + update.update_id, JSON.stringify(entry), { expirationTtl: 604800 });
      } catch (e) {
        console.log('kv write failed', String(e));
      }
    }

    return json({ ok: true, replied: sent.ok });
  },
};
