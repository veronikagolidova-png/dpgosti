const { webhookSecret, websiteRequest } = require('./website-bridge');

async function configureWebsiteWebhook() {
  let step = 'environment';
  try {
    const token = process.env.BOT_TOKEN;
    if (!token || !process.env.BOOKING_CHAT_ID) throw new Error('Missing configuration');
    const api = async (method, body) => {
      const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}), signal: AbortSignal.timeout(8000) });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error('Telegram configuration request failed');
      return data.result;
    };
    step = 'bot_identity';
    const me = await api('getMe');
    if (me.username?.toLowerCase() !== 'dpgosti_bot') throw new Error('Unexpected bot');
    step = 'booking_destination';
    await api('getChat', { chat_id: process.env.BOOKING_CHAT_ID });
    step = 'existing_webhook';
    const before = await api('getWebhookInfo');
    if (before.url !== 'https://dpgosti.vercel.app/api/webhook' || before.has_custom_certificate) throw new Error('Unexpected webhook');
    step = 'website_bridge';
    await websiteRequest(token, '/subscribers', { offset: 0 });
    step = 'webhook_secret';
    const parameters = { url: before.url, secret_token: webhookSecret(token), drop_pending_updates: false, max_connections: before.max_connections || 40 };
    if (before.allowed_updates) parameters.allowed_updates = before.allowed_updates;
    await api('setWebhook', parameters);
    return { ok: true, status: 'configured' };
  } catch {
    return { ok: false, step };
  }
}
module.exports = { configureWebsiteWebhook };
