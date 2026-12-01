// Aloqa formasi: xabarni Telegram botga yuboradi.
// Bot tokeni faqat serverda turadi (Vercel environment variable: TELEGRAM_BOT_TOKEN),
// brauzerga hech qachon chiqmaydi. Chat raqami: TELEGRAM_CHAT_ID.

const LIMITS = { name: 100, email: 200, message: 3000 };
const MIN_FILL_MS = 3000; // inson formani 3 soniyadan tez to'ldira olmaydi
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 5; // bitta IP dan 10 daqiqada ko'pi bilan 5 ta xabar
const hits = new Map(); // faqat shu funksiya nusxasi ichida (yengil himoya)

const ALLOWED_ORIGIN = /^https:\/\/((www\.)?oybekovic\.uz|portfolio-[a-z0-9-]+\.vercel\.app)$/;
const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function clean(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function rateLimited(ip, now) {
  const recent = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'method' });
  }

  const origin = req.headers.origin || '';
  if (!ALLOWED_ORIGIN.test(origin)) {
    return res.status(403).json({ ok: false, error: 'origin' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  if (!body || typeof body !== 'object') {
    return res.status(400).json({ ok: false, error: 'invalid' });
  }

  // Bot tuzog'i: odam ko'rmaydigan maydon to'ldirilgan yoki forma juda tez yuborilgan.
  // Botga "muvaffaqiyatli" deb javob beramiz, lekin hech narsa yubormaymiz.
  const elapsed = Number(body.elapsed);
  if (clean(body.company, 200) || !Number.isFinite(elapsed) || elapsed < MIN_FILL_MS) {
    return res.status(200).json({ ok: true });
  }

  const name = clean(body.name, LIMITS.name);
  const email = clean(body.email, LIMITS.email);
  const message = clean(body.message, LIMITS.message);
  if (!name || !message || !EMAIL.test(email)) {
    return res.status(400).json({ ok: false, error: 'invalid' });
  }

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (rateLimited(ip, Date.now())) {
    return res.status(429).json({ ok: false, error: 'rate' });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.error('contact: TELEGRAM_BOT_TOKEN yoki TELEGRAM_CHAT_ID sozlanmagan');
    return res.status(500).json({ ok: false, error: 'config' });
  }

  const text =
    '<b>🎉 New Message from Portfolio!</b>\n\n' +
    `👤 <b>Name:</b> ${escapeHtml(name)}\n` +
    `📧 <b>Email:</b> ${escapeHtml(email)}\n` +
    `💬 <b>Message:</b>\n${escapeHtml(message)}`;

  try {
    const tg = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }),
    });
    if (!tg.ok) {
      console.error('contact: Telegram javobi', tg.status);
      return res.status(502).json({ ok: false, error: 'upstream' });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('contact: Telegram bilan aloqa yo\'q', err && err.message);
    return res.status(502).json({ ok: false, error: 'upstream' });
  }
};

module.exports.escapeHtml = escapeHtml;
