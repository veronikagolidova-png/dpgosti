const MINI_APP_URL = 'https://dpgosti.vercel.app/';
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{32}$/;

function startBookingToken(text) {
  // Preserve case: the random identifier is base64url, not a command name.
  const match = String(text || '').trim().match(/^\/start(?:@DPgosti_bot)?\s+site_([A-Za-z0-9_-]{32})$/i);
  return match ? match[1] : null;
}

function bookingReply(token) {
  if (!TOKEN_PATTERN.test(token)) throw new Error('Invalid booking identifier');
  const url = new URL(MINI_APP_URL);
  url.searchParams.set('screen', 'booking');
  url.searchParams.set('source', 'website');
  url.searchParams.set('site_booking', token);
  return {
    text: 'Давайте продолжим вашу заявку с сайта 🖤\n\nНажмите «Открыть заявку»: адрес, дата, время, количество гостей и пожелания уже заполнены. Проверьте детали, добавьте имя и телефон и отправьте заявку. Бронь подтвердит администратор.',
    reply_markup: { inline_keyboard: [[{ text: 'Открыть заявку', web_app: { url: url.href } }]] }
  };
}

// Use the existing guests table, which is also used by current mailings.
// Never overwrite another Telegram account or an existing loyalty profile.
async function registerBookingGuest({ supabaseUrl, supabaseKey, user, phone }) {
  if (!Number.isSafeInteger(user?.id) || user.id <= 0) throw new Error('Invalid Telegram user');
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 10) digits = '7' + digits;
  if (digits.length === 11 && digits[0] === '8') digits = '7' + digits.slice(1);
  if (!/^\d{10,15}$/.test(digits)) throw new Error('Укажите телефон с кодом страны.');
  const normalizedPhone = '+' + digits;
  const base = String(supabaseUrl || '').replace(/\/$/, '').replace(/\/rest\/v1$/, '') + '/rest/v1/guests';
  const headers = { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}`, 'Content-Type': 'application/json' };
  const request = async (suffix, options = {}) => {
    const response = await fetch(base + suffix, { ...options, headers: { ...headers, ...options.headers }, signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('Не удалось сохранить контакт для уведомлений. Попробуйте ещё раз.');
    return response.json();
  };
  const existing = await request(`?telegram_id=eq.${user.id}&select=id&limit=1`);
  if (existing.length) return { linked: true };
  const guest = { telegram_id: user.id, phone: normalizedPhone, first_name: user.first_name || null, last_name: user.last_name || null, username: user.username || null, updated_at: new Date().toISOString() };
  const inserted = await request('?on_conflict=phone', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify(guest) });
  if (inserted.length) return { linked: true };
  // A phone already belonging to a different account must be resolved through
  // the existing guest-card flow; a booking cannot transfer its loyalty card.
  return { linked: false };
}

module.exports = { startBookingToken, bookingReply, registerBookingGuest };
