const { websiteSubscribers, appendWebsiteSubscribers } = require('../lib/website-bridge');
module.exports = async function handler(req, res) {
  const BOT_TOKEN = process.env.BOT_TOKEN;
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const SYNC_SECRET = process.env.SYNC_SECRET;

 const MINI_APP_URL = "https://dpgosti.vercel.app/?screen=booking&source=telegram_mailing&campaign=new_year_hours_2026_2027";
 const CAMPAIGN = "new_year_hours_2026_2027";

  const message = `<b>График работы в новогодние праздники 🎄</b>

Дорогие гости, в новогодние праздники мы работаем по следующему графику:

📍 <b>Северная, 299А</b>

31 декабря — с 20:00 до 06:00
1 января — с 17:00 до 03:00
Со 2 января — с 14:00 до 03:00

📍 <b>40 лет Победы, 148/2</b>

31 декабря — выходной
1 января — с 16:00 до 01:00
Со 2 января — с 12:00 до 01:00

Если ещё не знаешь, где провести новогоднюю ночь, ждём тебя на Северной! Работаем до 6 утра 🥂`;
  const buttonText = "Забронировать столик";

  if (!BOT_TOKEN || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !SYNC_SECRET) {
    return res.status(500).json({
      ok: false,
      error: "Missing environment variables"
    });
  }

  const key = String(req.query.key || "");
  const confirm = String(req.query.confirm || "");
 const limit = Math.min(Math.max(Number(req.query.limit || 20) || 20, 1), 20);
  const offset = Math.max(Number(req.query.offset || 0), 0);
const dryRun = confirm !== "yes";
  const campaign = String(req.query.campaign || "");
  if (campaign !== CAMPAIGN) {
    return res.status(409).json({ ok: false, error: "Устаревшая ссылка. Откройте ссылку текущей рассылки." });
  }
  if (!key && String(req.query.run || "") === "all" && dryRun) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).send('<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Новогодний график — Давай Покрепче</title><body style="font:17px Arial,sans-serif;max-width:600px;margin:50px auto;padding:20px"><h1>Новогодний график</h1><p>Введите действующий ключ рассылки (SYNC_SECRET) из Vercel. На следующем экране подтвердите запуск.</p><form method="get" action="/api/send-june-promo"><input type="hidden" name="campaign" value="new_year_hours_2026_2027"><input type="hidden" name="run" value="all"><label>Ключ рассылки <input type="password" name="key" required autocomplete="off"></label> <button type="submit">Продолжить</button></form></body></html>');
  }
  if (key !== SYNC_SECRET) {
    return res.status(401).json({
      ok: false,
      error: "Wrong key"
    });
  }


  // One browser tab orchestrates short requests, avoiding Vercel timeouts.
  if (String(req.query.run || "") === "all") {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    const safeKey = JSON.stringify(key).replace(/</g, "\\u003c");
    return res.status(200).send(`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Новогодний график — Давай Покрепче</title><style>body{font:17px Arial,sans-serif;max-width:600px;margin:50px auto;padding:20px;line-height:1.5}h1{font-size:26px}#status{white-space:pre-line}button{padding:12px 20px;font-size:16px}</style></head><body><h1>Новогодний график</h1><p>Не закрывайте эту вкладку до завершения. Отправка идёт партиями по 20 человек.</p><div style="background:#f4f4f4;padding:16px;border-radius:12px;white-space:pre-line">${message}<div style="text-align:center;padding:10px;margin-top:12px;background:white;border-radius:8px">${buttonText}</div></div><p id="status">Проверьте текст и нажмите «Запустить рассылку».</p><button id="resume">Запустить рассылку</button><script>
const secret=${safeKey};
const storageKey="new_year_hours_2026_2027_next_offset";
const initialOffset=Number(new URLSearchParams(location.search).get("offset")||0);
let offset=Math.max(initialOffset,Number(localStorage.getItem(storageKey)||initialOffset));
let sent=0, errors=0, checked=0;
const status=document.getElementById("status");
const button=document.getElementById("resume");
let running=false;
async function run(){
 if(running)return;
 running=true;button.hidden=true;
 try{
  while(true){
   status.textContent="Обработано в этом запуске: "+checked+"\\nОтправлено: "+sent+"\\nОшибок: "+errors+"\\nСледующая позиция: "+offset;
   const url="/api/send-june-promo?key="+encodeURIComponent(secret)+"&campaign=new_year_hours_2026_2027&confirm=yes&limit=20&offset="+offset;
   const response=await fetch(url,{cache:"no-store"});
   const data=await response.json();
   if(!response.ok||!data.ok)throw new Error(data.error?.message||JSON.stringify(data.error||"Ошибка сервера"));
   checked+=data.checked||0;sent+=data.sent||0;errors+=data.errors||0;
   offset+=data.checked||0;
   localStorage.setItem(storageKey,String(offset));
   if(!data.hasMore||!data.checked){
    status.textContent="Готово!\\nОбработано в этом запуске: "+checked+"\\nОтправлено: "+sent+"\\nОшибок: "+errors+"\\nСледующая позиция: "+offset;
    break;
   }
   await new Promise(resolve=>setTimeout(resolve,500));
  }
 }catch(e){
  status.textContent="Остановлено: "+String(e.message||e)+"\\nУже обработано: "+checked+"\\nОтправлено: "+sent+"\\nСледующая позиция: "+offset+"\\nНажмите «Продолжить» для повторной попытки.";
  button.hidden=false;
 }finally{running=false;}
}
button.addEventListener("click",()=>{button.textContent="Продолжить";run();});
</script></body></html>`);
  }




  try {
    const guestsResult = await getGuests({
  supabaseUrl: SUPABASE_URL,
  supabaseKey: SUPABASE_SERVICE_ROLE_KEY,
  limit,
  offset
});

    if (!guestsResult.ok) {
      return res.status(500).json({
        ok: false,
        step: "get_guests",
        error: guestsResult.error
      });
    }

    const guests = guestsResult.data || [];

    const result = {
      ok: true,
      mode: dryRun ? "dry_run" : "send",
      checked: guests.length,
      offset,
      limit,
      hasMore: guests.length === limit,
      wouldSend: 0,
      sent: 0,
      skippedNoTelegramId: 0,
      errors: 0,
      items: []
    };

    for (const guest of guests) {
      if (!guest.telegram_id) {
        result.skippedNoTelegramId++;
        continue;
      }

      if (dryRun) {
        result.wouldSend++;
        result.items.push({
          telegram_id: guest.telegram_id,
          phone: guest.phone,
          status: "would_send"
        });
        continue;
      }

     const sendResult = await sendTelegramMessage({
  token: BOT_TOKEN,
  chatId: guest.telegram_id,
  text: message,
  buttonText,
  buttonUrl: MINI_APP_URL
});
      if (!sendResult.ok) {
        result.errors++;
        result.items.push({
          telegram_id: guest.telegram_id,
          phone: guest.phone,
          status: "error",
          error: sendResult.error
        });

        await sleep(250);
        continue;
      }

      result.sent++;
      result.items.push({
        telegram_id: guest.telegram_id,
        phone: guest.phone,
        status: "sent"
      });

      await sleep(250);
    }

    return res.status(200).json(result);

  } catch (error) {
    return res.status(500).json({
      ok: false,
      error: String(error)
    });
  }
};

function cleanSupabaseUrl(url) {
  return String(url || "")
    .replace(/\/$/, "")
    .replace(/\/rest\/v1$/, "");
}

async function getGuests({ supabaseUrl, supabaseKey, limit, offset }) {
  const baseUrl = cleanSupabaseUrl(supabaseUrl);
  const guests = [];
  // Keep the existing audience order, then append new website contacts. A guest
  // with both a loyalty card and a website subscription receives only one copy.
  for (let pageOffset = 0; ; pageOffset += 1000) {
    const response = await fetch(`${baseUrl}/rest/v1/guests?select=id,telegram_id,phone&telegram_id=not.is.null&order=id.asc&limit=1000&offset=${pageOffset}`, {
      headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }, signal: AbortSignal.timeout(10000)
    });
    const page = await response.json();
    if (!response.ok || !Array.isArray(page)) return { ok: false, error: 'Could not load mailing audience' };
    guests.push(...page);
    if (page.length < 1000) break;
  }
  const ids = await websiteSubscribers(process.env.BOT_TOKEN);
  return { ok: true, data: appendWebsiteSubscribers(guests, ids).slice(offset, offset + limit) };
}

async function sendTelegramMessage({ token, chatId, text, buttonText, buttonUrl }) {
  const response = await fetch(
    `https://api.telegram.org/bot${token}/sendMessage`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML",
        reply_markup: {
          inline_keyboard: [
            [
             {
  text: buttonText,
  web_app: { url: buttonUrl }
}
            ]
          ]
        }
      })
    }
  );

  const data = await response.json();

  if (!response.ok || !data.ok) {
    return {
      ok: false,
      error: data
    };
  }

  return {
    ok: true
  };
}
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
