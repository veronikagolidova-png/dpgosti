(function (root) {
  'use strict';
  const CLAIM_URL = 'https://biznesenoc.ru/api/booking-handoffs/claim';
  const BRANCHES = { '40let': '40 лет Победы 148/2', severnaya: 'Северная 299А' };

  function fields(booking) {
    const branch = BRANCHES[booking?.venueId];
    if (!branch || !/^\d{4}-\d{2}-\d{2}$/.test(booking.date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(booking.time) || !Number.isInteger(booking.guests) || booking.guests < 1 || booking.guests > 30) throw new Error('Не удалось прочитать детали заявки. Выберите их в форме.');
    return {
      bookingBranch: branch, bookingDate: booking.date, bookingTime: booking.time, bookingGuests: String(booking.guests),
      bookingComment: [booking.format && `Формат: ${booking.format}`, booking.occasion && `Повод: ${booking.occasion}`, booking.comment && `Пожелания: ${booking.comment}`].filter(Boolean).join('\n')
    };
  }

  async function load({ tg, document, location, fetch, showScreen, setState }) {
    const token = new URLSearchParams(location.search).get('site_booking');
    if (!token) return;
    const notice = document.getElementById('siteBookingNotice');
    const submit = document.getElementById('bookingSubmitBtn');
    const retry = document.getElementById('siteBookingRetry');
    const inputIds = ['bookingBranch', 'bookingDate', 'bookingTime', 'bookingGuests', 'bookingComment'];
    const inform = text => { notice.hidden = false; notice.textContent = text; };
    showScreen('bookingScreen');
    setState('loading');
    submit.disabled = true;
    inputIds.forEach(id => { document.getElementById(id).disabled = true; });
    retry.hidden = true;
    inform('Загружаем детали заявки с сайта…');
    try {
      if (!/^[A-Za-z0-9_-]{32}$/.test(token)) throw new Error('Некорректная ссылка. Создайте новую заявку на сайте.');
      if (!tg?.initData) throw new Error('Откройте эту заявку кнопкой «Открыть заявку» в Telegram-боте.');
      const response = await fetch(CLAIM_URL, { method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, initData: tg.initData }), signal: AbortSignal.timeout(15000) });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Не удалось загрузить заявку. Попробуйте ещё раз.');
      for (const [id, value] of Object.entries(fields(data.booking))) document.getElementById(id).value = value;
      setState('ready');
      inform('Детали с сайта перенесены. Проверьте имя и телефон, затем отправьте заявку. Бронь подтвердит администратор.');
      submit.disabled = false;
    } catch (error) {
      setState('error');
      inform(error.name === 'TimeoutError' || error instanceof TypeError ? 'Не удалось загрузить заявку. Проверьте соединение и нажмите «Повторить загрузку».' : error.message);
      retry.hidden = false;
    } finally {
      inputIds.forEach(id => { document.getElementById(id).disabled = false; });
    }
  }
  const api = { fields, load };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DpWebsiteBooking = api;
})(typeof window === 'undefined' ? globalThis : window);
