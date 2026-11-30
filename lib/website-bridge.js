const crypto = require('crypto');
const API = 'https://biznesenoc.ru/api/booking-handoffs/bot';

function webhookSecret(token) {
  return crypto.createHmac('sha256', token).update('dpgosti:webhook:website:v1').digest('hex');
}
function trustedWebhook(req, token) {
  const actual = req.headers?.['x-telegram-bot-api-secret-token'];
  return typeof actual === 'string' && /^[a-f0-9]{64}$/.test(actual) && crypto.timingSafeEqual(Buffer.from(actual), Buffer.from(webhookSecret(token)));
}
function signature(token, action, timestamp, body) {
  const key = crypto.createHmac('sha256', token).update('dpgosti:website:bridge:v1').digest();
  return crypto.createHmac('sha256', key).update(`v1\n${action}\n${timestamp}\n${JSON.stringify(body)}`).digest('hex');
}
function trustedBridgeRequest(req, token, action) {
  const timestamp = req.headers?.['x-davai-time'];
  const actual = req.headers?.['x-davai-signature'];
  if (typeof timestamp !== 'string' || !/^\d{10}$/.test(timestamp) || Math.abs(Date.now()/1000 - Number(timestamp)) > 300 || typeof actual !== 'string' || !/^[a-f0-9]{64}$/.test(actual)) return false;
  return crypto.timingSafeEqual(Buffer.from(actual), Buffer.from(signature(token, action, timestamp, req.body)));
}
async function websiteRequest(token, action, body) {
  const timestamp = String(Math.floor(Date.now() / 1000));
  let response, result;
  try {
    response = await fetch(API + action, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Davai-Time': timestamp, 'X-Davai-Signature': signature(token, action, timestamp, body) }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) });
    result = await response.json();
  } catch { throw new Error('Website bridge unavailable'); }
  if (!response.ok || !result?.ok) throw new Error('Website bridge rejected request');
  return result;
}
async function websiteSubscribers(token) {
  const ids = [];
  for (let offset = 0; ; offset += 1000) {
    const page = await websiteRequest(token, '/subscribers', { offset });
    if (!Array.isArray(page.ids) || page.ids.some(id => !/^\d+$/.test(id))) throw new Error('Invalid subscribers response');
    ids.push(...page.ids);
    if (!page.hasMore) return ids;
  }
}
function appendWebsiteSubscribers(guests, ids) {
  const known = new Set(guests.map(g => String(g.telegram_id)));
  const result = [...guests];
  for (const id of ids) {
    if (known.has(String(id))) continue;
    known.add(String(id));
    result.push({ id: `website:${id}`, telegram_id: id, phone: null });
  }
  return result;
}
module.exports = { webhookSecret, trustedWebhook, trustedBridgeRequest, signature, websiteRequest, websiteSubscribers, appendWebsiteSubscribers };
