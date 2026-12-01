const { websiteRequest } = require('./website-bridge');

function summary(booking) {
  const [year, month, day] = booking.date.split('-');
  return [`Адрес: ${booking.venueName}, ${booking.address}`, `Дата: ${day}.${month}.${year}`, `Время: ${booking.time} (МСК)`, `Гостей: ${booking.guests}`, booking.name && `Имя: ${booking.name}`, booking.phone && `Телефон: ${booking.phone}`, booking.format && `Формат: ${booking.format}`, booking.occasion && `Повод: ${booking.occasion}`, booking.comment && `Пожелания: ${booking.comment}`].filter(Boolean).join('\n');
}
class DeliveryError extends Error {
  constructor(uncertain) { super('Telegram delivery failed'); this.uncertain = uncertain; }
}
async function telegramSend(token, body) {
  let response, data;
  try {
    response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) });
    data = await response.json();
  } catch { throw new DeliveryError(true); }
  if (data?.ok === false) throw new DeliveryError(false);
  if (!response.ok || data?.ok !== true || !Number.isSafeInteger(data.result?.message_id)) throw new DeliveryError(true);
  return data.result.message_id;
}

async function submit({ botToken, input, request = websiteRequest, send = telegramSend }) {
  const result = await request(botToken, '/prepare', input);
  if (result.status === 'expired' || result.status === 'sending' || result.status === 'uncertain') return result;
  if (!['ready', 'sent'].includes(result.status)) throw new Error('Invalid booking state');
  const details = summary(result.booking);
  if (result.status === 'ready') {
    const user = input.user;
    const name = [user.first_name, user.last_name].filter(Boolean).join(' ').slice(0,200) || 'Гость';
    const contact = /^[A-Za-z0-9_]{5,32}$/.test(user.username || '') ? `https://t.me/${user.username}` : `tg://user?id=${user.id}`;
    let messageId;
    try {
      messageId = await send(botToken, { chat_id: input.groupId, text: `🖤 Заявка с сайта · ${result.reference}\n\n${details}\n\nПрофиль Telegram: ${name}\nTelegram: ${user.username ? '@' + user.username : 'без username'}\nTelegram ID: ${user.id}\n\nСвяжитесь с гостем для подтверждения.`, reply_markup: { inline_keyboard: [[{ text: 'Написать гостю', url: contact }], [{ text: '✅ Бронь передала', callback_data: 'booking_done' }]] } });
    } catch (error) {
      const uncertain = !(error instanceof DeliveryError) || error.uncertain;
      await request(botToken, '/finish', { ...input, attemptId: result.attemptId, outcome: uncertain ? 'uncertain' : 'pending' });
      if (uncertain) return { status: 'uncertain' };
      throw error;
    }
    // Retry recording the same result, never the successful Telegram send.
    let recorded = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      try { await request(botToken, '/finish', { ...input, attemptId: result.attemptId, outcome: 'sent', messageId }); recorded = true; break; }
      catch { /* A retried finish is idempotent on attemptId + messageId. */ }
    }
    if (!recorded) throw new Error('Booking delivery awaits reconciliation');
  }
  if (!result.acknowledged) {
    await send(botToken, { chat_id: input.user.id, text: `${result.status === 'sent' ? 'Эта заявка уже передана администратору ✅' : 'Заявка передана администратору ✅'}\n\n${details}\n\nПовторно отправлять ничего не нужно. Ожидайте подтверждения — администратор свяжется с вами в Telegram.\n\nТеперь уведомления от «Давай Покрепче» могут приходить в этот чат.` });
    await request(botToken, '/ack', input);
  }
  return { status: 'sent' };
}
module.exports = { submit, summary, telegramSend, DeliveryError };
