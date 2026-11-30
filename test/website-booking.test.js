const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const vm = require('node:vm');
const { startBookingToken, bookingReply, registerBookingGuest } = require('../lib/website-booking');
const { fields, load } = require('../site-booking');
const token = 'AbC_0123456789-abcdefghijklmnopq';
assert.equal(token.length, 32);
const booking = { venueId: '40let', date: '2026-12-05', time: '20:15', guests: 6, format: 'Настольные игры', occasion: 'День рождения', comment: '<script>literal text</script>' };

test('Start keeps the exact identifier and gives a filled-form Mini App link; legacy Start stays separate', () => {
  assert.equal(startBookingToken('/start site_' + token), token);
  assert.equal(startBookingToken('/start@DPgosti_bot site_' + token), token);
  for (const text of ['/start', '/start@anotherbot site_' + token, '/start site_short', '/start https://evil.test']) assert.equal(startBookingToken(text), null);
  const reply = bookingReply(token);
  const url = new URL(reply.reply_markup.inline_keyboard[0][0].web_app.url);
  assert.equal(url.origin, 'https://dpgosti.vercel.app');
  assert.equal(url.searchParams.get('site_booking'), token);
  assert.equal(url.searchParams.get('screen'), 'booking');
});

test('both venues, all site fields and literal special characters reach the correct inputs', () => {
  const result = fields(booking);
  assert.equal(result.bookingBranch, '40 лет Победы 148/2');
  assert.equal(fields({ ...booking, venueId: 'severnaya' }).bookingBranch, 'Северная 299А');
  assert.equal(result.bookingGuests, '6');
  assert.match(result.bookingComment, /Настольные игры\nПовод: День рождения\nПожелания: <script>/);
  assert.throws(() => fields({ ...booking, venueId: 'removed' }));
});

test('Mini App prefills after authenticated claim, preserves name/phone, handles expiry and network retry without sending', async () => {
  const elements = Object.fromEntries(['siteBookingNotice', 'siteBookingRetry', 'bookingSubmitBtn', 'bookingName', 'bookingPhone', 'bookingBranch', 'bookingDate', 'bookingTime', 'bookingGuests', 'bookingComment'].map(id => [id, { value: '', hidden: true, disabled: false }]));
  elements.bookingName.value = 'Имя гостя'; elements.bookingPhone.value = '+70000000000';
  let state, calls = 0;
  const args = { tg: { initData: 'signed-data' }, document: { getElementById: id => elements[id] }, location: { search: '?site_booking=' + token }, showScreen: id => assert.equal(id, 'bookingScreen'), setState: value => { state = value; }, fetch: async (url, options) => {
    calls++; assert.equal(url, 'https://biznesenoc.ru/api/booking-handoffs/claim');
    assert.deepEqual(JSON.parse(options.body), { token, initData: 'signed-data' });
    assert.equal(options.credentials, 'omit');
    return { ok: true, json: async () => ({ ok: true, booking }) };
  } };
  await load(args);
  assert.equal(state, 'ready'); assert.equal(calls, 1); assert.equal(elements.bookingSubmitBtn.disabled, false);
  assert.equal(elements.bookingName.value, 'Имя гостя'); assert.equal(elements.bookingPhone.value, '+70000000000');
  assert.equal(elements.bookingDate.value, '2026-12-05');
  await load({ ...args, fetch: async () => ({ ok: false, json: async () => ({ error: 'Ссылка устарела' }) }) });
  assert.equal(state, 'error'); assert.equal(elements.bookingSubmitBtn.disabled, true); assert.equal(elements.siteBookingRetry.hidden, false);
  assert.match(elements.siteBookingNotice.textContent, /устарела/);
  await load(args); assert.equal(state, 'ready');
  await load({ ...args, tg: null }); assert.equal(state, 'error'); assert.equal(calls, 2);
});

test('notifications registration preserves existing cards and never transfers another guest phone', async t => {
  const bodies = [];
  let answers = [[{ id: 1 }]];
  t.mock.method(globalThis, 'fetch', async (url, options) => { bodies.push({ url, ...options }); return { ok: true, json: async () => answers.shift() }; });
  const args = { supabaseUrl: 'https://db.test', supabaseKey: 'fake', user: { id: 777, first_name: 'Гость' }, phone: '8 (999) 123-45-67' };
  assert.deepEqual(await registerBookingGuest(args), { linked: true }); assert.equal(bodies.length, 1);
  answers = [[], [{ id: 2 }]];
  assert.deepEqual(await registerBookingGuest(args), { linked: true });
  const payload = JSON.parse(bodies.at(-1).body);
  assert.equal(payload.phone, '+79991234567'); assert.equal(payload.telegram_id, 777);
  assert.ok(!('bonus_balance' in payload)); assert.ok(!('iiko_card_number' in payload));
  assert.match(bodies.at(-1).headers.Prefer, /ignore-duplicates/);
  answers = [[], []];
  assert.deepEqual(await registerBookingGuest(args), { linked: false });
  assert.ok(!bodies.some(b => b.method === 'PATCH'));
});

test('real webhook handles site Start and ordinary Start without touching admin callbacks', async t => {
  const original = { ...process.env };
  Object.assign(process.env, { BOT_TOKEN: 'fake-token', SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'fake-key' });
  t.after(() => { process.env = original; });
  const messages = [];
  t.mock.method(globalThis, 'fetch', async (_url, options) => { messages.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; });
  const handler = require('../api/webhook');
  const response = { status(code) { assert.equal(code, 200); return this; }, json(value) { assert.equal(value.ok, true); } };
  await handler({ method: 'POST', body: { message: { text: '/start site_' + token, chat: { id: 777, type: 'private' } } } }, response);
  assert.ok(messages[0].reply_markup.inline_keyboard[0][0].web_app);
  await handler({ method: 'POST', body: { message: { text: '/start', chat: { id: 777, type: 'private' } } } }, response);
  assert.match(messages[1].text, /карта гостя/);
});

test('inline Mini App script parses after integration', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8');
  for (const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)) if (match[1].trim()) new vm.Script(match[1]);
  assert.ok(!html.includes('console.log("INIT DATA:'));
});

test('confirmed website booking reaches existing group with every field; legacy bookings keep their path', async t => {
  const original = { ...process.env };
  Object.assign(process.env, { BOT_TOKEN: 'fake-test-token', BOOKING_CHAT_ID: '-10012345', SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'fake' });
  t.after(() => { process.env = original; });
  const user = { id: 777, first_name: 'Тест', username: 'test_guest' };
  const init = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify(user) });
  init.sort();
  const secret = crypto.createHmac('sha256', 'WebAppData').update(process.env.BOT_TOKEN).digest();
  init.set('hash', crypto.createHmac('sha256', secret).update([...init].map(([k, v]) => `${k}=${v}`).join('\n')).digest('hex'));
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, body: options.body ? JSON.parse(options.body) : null });
    const result = url.includes('/guests?telegram_id=') ? [] : url.includes('/guests?on_conflict=') ? [{ id: 1 }] : { ok: true };
    return { ok: true, json: async () => result };
  });
  delete require.cache[require.resolve('../api/booking')];
  const handler = require('../api/booking');
  let status, result;
  const res = { status(code) { status = code; return this; }, json(data) { result = data; } };
  const body = { initData: init.toString(), name: 'Тест', phone: '+79990000000', branch: '40 лет Победы 148/2', date: booking.date, time: booking.time, guests: String(booking.guests), comment: fields(booking).bookingComment, source: 'website' };
  await handler({ method: 'POST', body }, res);
  assert.equal(status, 200); assert.equal(result.notificationsLinked, true);
  const message = calls.find(c => c.url.endsWith('/sendMessage')).body;
  assert.equal(message.chat_id, '-10012345');
  for (const value of ['Тест', '+79990000000', '20:15', 'Гостей: 6', 'День рождения', 'Настольные игры', 'Сайт → Telegram']) assert.ok(message.text.includes(value));
  assert.equal(message.reply_markup.inline_keyboard[1][0].callback_data, 'booking_done');
  const stored = calls.find(c => c.url.endsWith('/bookings')).body;
  assert.equal(stored.source, 'website'); assert.equal(stored.branch, body.branch); assert.equal(stored.telegram_id, 777);
  calls.length = 0;
  await handler({ method: 'POST', body: { ...body, source: 'mini_app' } }, res);
  assert.equal(status, 200); assert.ok(!calls.some(c => c.url.includes('/guests')));
  assert.match(calls.find(c => c.url.endsWith('/sendMessage')).body.text, /Источник: Mini App/);
  calls.length = 0;
  await handler({ method: 'POST', body: { ...body, initData: 'hash=invalid' } }, res);
  assert.equal(status, 401); assert.equal(calls.length, 0);
});
