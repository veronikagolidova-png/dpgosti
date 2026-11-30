const crypto = require("crypto");
const { registerBookingGuest } = require('../lib/website-booking');
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(200).json({
      ok: true,
      message: "Booking endpoint is working"
    });
  }

  const BOT_TOKEN = process.env.BOT_TOKEN;
  const BOOKING_CHAT_ID = process.env.BOOKING_CHAT_ID;

  if (!BOT_TOKEN || !BOOKING_CHAT_ID) {
    return res.status(500).json({
      ok: false,
      error: "BOT_TOKEN or BOOKING_CHAT_ID is not set"
    });
  }

  try {
    const body = typeof req.body === "string"
      ? JSON.parse(req.body)
      : req.body;

    const initData = body.initData;
    const type = cleanText(body.type) || "booking";

    if (!initData) {
      return res.status(400).json({
        ok: false,
        error: "initData is required"
      });
    }

    const validation = validateTelegramInitData(initData, BOT_TOKEN);

    if (!validation.ok) {
      return res.status(401).json({
        ok: false,
        error: "Invalid Telegram initData"
      });
    }

    const telegramUser = validation.user || {};
    const guestLink = getTelegramUserLink(telegramUser);

    // =========================
    // ЗАПИСЬ НА ТУРНИР
    // =========================

    if (type === "tournament") {
      const name = cleanText(body.name);
      const phone = cleanText(body.phone);
      const tournament = cleanText(body.tournament);

      if (!name || !phone || !tournament) {
        return res.status(400).json({
          ok: false,
          error: "Заполните ФИО, телефон и выберите турнир"
        });
      }

      const message =
        `♟ НОВАЯ ЗАПИСЬ НА ТУРНИР\n\n` +
        `ФИО: ${name}\n` +
        `Телефон: ${phone}\n` +
        `Турнир: ${tournament}\n\n` +
        `Telegram: ${telegramUser.username ? "@" + telegramUser.username : "без username"}\n` +
        `Telegram ID: ${telegramUser.id || "—"}\n\n` +
        `Источник: Mini App`;

      const inlineKeyboard = [];

      if (guestLink) {
        inlineKeyboard.push([
          {
            text: "Написать участнику",
            url: guestLink
          }
        ]);
      }

      inlineKeyboard.push([
        {
          text: "✅ Запись принята",
          callback_data: "tournament_done"
        }
      ]);

      const telegramResult = await sendTelegramMessage(
        BOT_TOKEN,
        BOOKING_CHAT_ID,
        message,
        {
          inline_keyboard: inlineKeyboard
        }
      );

      if (!telegramResult.ok) {
        console.error("Telegram tournament send error:", telegramResult);

        return res.status(500).json({
          ok: false,
          error: "Telegram не принял сообщение",
          telegram_error: telegramResult
        });
      }

      return res.status(200).json({
        ok: true,
        message: "Tournament registration sent"
      });
    }

    // =========================
    // ОБЫЧНАЯ БРОНЬ
    // =========================

    const name = cleanText(body.name);
    const phone = cleanText(body.phone);
    const date = cleanText(body.date);
    const time = cleanText(body.time);
    const guests = cleanText(body.guests);
    const comment = cleanText(body.comment);
    const fromWebsite = cleanText(body.source) === 'website';

    if (!name || !phone || !date || !time || !guests) {
      return res.status(400).json({
        ok: false,
        error: "Заполните имя, телефон, дату, время и количество гостей"
      });
    }

    let notificationsLinked = true;
    if (fromWebsite) {
      const authDate = Number(new URLSearchParams(initData).get('auth_date'));
      const now = Date.now() / 1000;
      if (!Number.isSafeInteger(authDate) || authDate < now - 3600 || authDate > now + 60) {
        return res.status(401).json({ ok: false, error: 'Откройте заявку заново кнопкой в Telegram.' });
      }
      const registration = await registerBookingGuest({ supabaseUrl: SUPABASE_URL, supabaseKey: SUPABASE_SERVICE_ROLE_KEY, user: telegramUser, phone });
      notificationsLinked = registration.linked;
    }

    const message =
      `🍾 Новая бронь\n\n` +
      `Имя: ${name}\n` +
      `Телефон: ${phone}\n` +
      `Дата: ${formatDateRu(date)}\n` +
      `Время: ${time}\n` +
      `Гостей: ${guests}\n` +
      `Комментарий: ${comment || "—"}\n\n` +
      `Telegram: ${telegramUser.username ? "@" + telegramUser.username : "без username"}\n` +
      `Telegram ID: ${telegramUser.id || "—"}\n\n` +
      `Источник: ${fromWebsite ? 'Сайт → Telegram' : 'Mini App'}`;

    const inlineKeyboard = [];

    if (guestLink) {
      inlineKeyboard.push([
        {
          text: "Написать гостю",
          url: guestLink
        }
      ]);
    }

    inlineKeyboard.push([
      {
        text: "✅ Бронь передала",
        callback_data: "booking_done"
      }
    ]);

    const telegramResult = await sendTelegramMessage(
      BOT_TOKEN,
      BOOKING_CHAT_ID,
      message,
      {
        inline_keyboard: inlineKeyboard
      }
    );

    if (!telegramResult.ok) {
      console.error("Telegram send error:", telegramResult);

      return res.status(500).json({
        ok: false,
        error: "Telegram не принял сообщение",
        telegram_error: telegramResult
      });
    }
await saveBookingToSupabase({
  telegramId: telegramUser.id || null,
  name,
  phone,
  date,
  time,
  branch: cleanText(body.branch),
  source: cleanText(body.source) || "mini_app",
  campaign: cleanText(body.campaign) || null
});
    return res.status(200).json({
      ok: true,
      message: "Booking sent",
      notificationsLinked
    });

  } catch (error) {
    console.error("Booking endpoint error:", error);

    return res.status(500).json({
      ok: false,
      error: "Booking endpoint failed",
      details: String(error.message || error)
    });
  }
};

function cleanText(value) {
  return String(value || "").trim();
}

function formatDateRu(dateStr) {
  if (!dateStr || typeof dateStr !== "string") {
    return dateStr;
  }

  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (!match) {
    return dateStr;
  }

  const months = [
    "января",
    "февраля",
    "марта",
    "апреля",
    "мая",
    "июня",
    "июля",
    "августа",
    "сентября",
    "октября",
    "ноября",
    "декабря"
  ];

  const year = match[1];
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);

  return `${day} ${months[month - 1]} ${year} года`;
}

function getTelegramUserLink(user) {
  if (user && user.username) {
    return `https://t.me/${user.username}`;
  }

  if (user && user.id) {
    return `tg://user?id=${user.id}`;
  }

  return null;
}

function validateTelegramInitData(initData, botToken) {
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");

  if (!hash) {
    return {
      ok: false,
      error: "Hash not found"
    };
  }

  params.delete("hash");

  const dataCheckString = Array.from(params.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  const secretKey = crypto
    .createHmac("sha256", "WebAppData")
    .update(botToken)
    .digest();

  const calculatedHash = crypto
    .createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  const hashBuffer = Buffer.from(hash, "hex");
  const calculatedBuffer = Buffer.from(calculatedHash, "hex");

  if (
    hashBuffer.length !== calculatedBuffer.length ||
    !crypto.timingSafeEqual(hashBuffer, calculatedBuffer)
  ) {
    return {
      ok: false,
      error: "Hash mismatch"
    };
  }

  const userRaw = params.get("user");
  const user = userRaw ? JSON.parse(userRaw) : null;

  return {
    ok: true,
    user
  };
}

async function sendTelegramMessage(
  token,
  chatId,
  text,
  replyMarkup = null
) {
  const url =
    `https://api.telegram.org/bot${token}/sendMessage`;

  const body = {
    chat_id: chatId,
    text
  };

  if (replyMarkup) {
    body.reply_markup = replyMarkup;
  }

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  const data = await response.json();

  return data;
}
async function saveBookingToSupabase({
  telegramId,
  name,
  phone,
  date,
  time,
  branch,
  source,
  campaign
}) {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Supabase environment variables are not set");
  }

  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/bookings`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        "Prefer": "return=minimal"
      },
      body: JSON.stringify({
        telegram_id: telegramId,
        name: name,
        phone: phone,
        booking_date: date,
        booking_time: time,
        branch: branch || null,
        source: source || "mini_app",
        campaign: campaign || null
      })
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Supabase booking save error:", errorText);
    throw new Error("Не удалось сохранить бронь в Supabase");
  }
}
