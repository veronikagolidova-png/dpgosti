// Runs only in the existing production Vercel environment. Secrets stay in env.
const { webhookSecret, websiteRequest } = require('../lib/website-bridge');
async function configure() {
  if (process.env.VERCEL_ENV !== 'production') return;
  const token = process.env.BOT_TOKEN;
  if (!token) throw new Error('BOT_TOKEN is required for the website integration');
  if (!process.env.BOOKING_CHAT_ID) throw new Error('Booking destination is required');
  const api = async (method, body) => {
    const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}), signal: AbortSignal.timeout(15000) });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error('Telegram configuration request failed');
    return data.result;
  };
  const me = await api('getMe');
  if (me.username?.toLowerCase() !== 'dpgosti_bot') throw new Error('Unexpected bot');
  await api('getChat', { chat_id: process.env.BOOKING_CHAT_ID });
  const before = await api('getWebhookInfo');
  if (before.url !== 'https://dpgosti.vercel.app/api/webhook' || before.has_custom_certificate) throw new Error('Unexpected webhook configuration; existing handler preserved');
  // Read-only integration probe before enabling the new handler. Do not deploy
  // a bot that cannot authenticate to the website; never send a test booking.
  await websiteRequest(token, '/subscribers', { offset: 0 });
  const parameters = { url: before.url, secret_token: webhookSecret(token), drop_pending_updates: false, max_connections: before.max_connections || 40 };
  if (before.allowed_updates) parameters.allowed_updates = before.allowed_updates;
  await api('setWebhook', parameters);
  console.log('Existing webhook URL preserved; website requests authenticated; pending updates retained.');
}
configure().catch(() => { console.error('Could not configure authenticated website booking webhook. No credentials printed.'); process.exitCode = 1; });
