module.exports = async function handler(req, res) {
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const IIKO_API_LOGIN = process.env.IIKO_API_LOGIN;
  const IIKO_ORGANIZATION_ID = process.env.IIKO_ORGANIZATION_ID;
  const SYNC_SECRET = process.env.SYNC_SECRET;

  const key = String(req.query.key || "");
  const limit = Math.min(Math.max(Number(req.query.limit || 15) || 15, 1), 20);
  const offset = Math.max(Number(req.query.offset || 0) || 0, 0);

  if (!SYNC_SECRET || key !== SYNC_SECRET) {
    return res.status(401).json({ ok: false, error: "Wrong key" });
  }

  if (String(req.query.mode || "") === "organizations") {
    res.setHeader("Cache-Control", "no-store");
    if (!IIKO_API_LOGIN || !process.env.IIKO_APP_ID || !process.env.IIKO_CLIENT_SECRET) {
      return res.status(500).json({ ok: false, error: "Missing iiko credentials" });
    }
    try {
      const token = await getIikoToken(IIKO_API_LOGIN);
      const response = await fetch("https://api-ru.iiko.services/api/1/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: "{}",
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) return res.status(502).json({ ok: false, step: "organizations", status: response.status });
      const data = await response.json();
      if (!Array.isArray(data.organizations)) return res.status(502).json({ ok: false, error: "Invalid organizations response" });
      return res.status(200).json({ ok: true, organizations: data.organizations.map(({ id, name }) => ({ id, name })), configuredOrganizationMatches: data.organizations.some(org => org.id === IIKO_ORGANIZATION_ID) });
    } catch (error) {
      return res.status(502).json({ ok: false, step: "authorization_or_network", error: "Unable to complete iiko check" });
    }
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !IIKO_API_LOGIN || !IIKO_ORGANIZATION_ID) {
    return res.status(500).json({ ok: false, error: "Missing environment variables" });
  }

  try {
    const token = await getIikoToken(IIKO_API_LOGIN);

    const guests = await getSupabaseGuests({
      supabaseUrl: SUPABASE_URL,
      supabaseKey: SUPABASE_SERVICE_ROLE_KEY,
      limit,
      offset
    });

    const result = {
      ok: true,
      checked: guests.length,
      offset,
      limit,
      hasMore: guests.length === limit,
      updated: 0,
      skippedNoPhone: 0,
      notFoundInIiko: 0,
      errors: 0,
      items: []
    };

    for (const guest of guests) {
      if (!guest.phone) {
        result.skippedNoPhone++;
        continue;
      }

      try {
        const iiko = await getIikoCustomerByPhone({
          token,
          organizationId: IIKO_ORGANIZATION_ID,
          phone: guest.phone
        });

        if (!iiko.ok) {
          result.notFoundInIiko++;
          result.items.push({
            phone: guest.phone,
            status: "not_found_in_iiko",
            error: iiko.error
          });
          await sleep(250);
          continue;
        }

        const customer = iiko.customer;

        const payload = {
          iiko_customer_id: customer.id || guest.iiko_customer_id || null,
          bonus_balance: iiko.totalBalance || 0,
          iiko_first_name: customer.name || null,
          iiko_last_name: customer.surname || null,
          iiko_middle_name: customer.middleName || null,
          first_name: customer.name || guest.first_name || null,
          last_name: customer.surname || guest.last_name || null,
          middle_name: customer.middleName || guest.middle_name || null,
          birthday: customer.birthday || guest.birthday || null,
          iiko_sync_error: null,
          needs_iiko_sync: false,
          updated_at: new Date().toISOString()
        };

        await updateGuest({
          supabaseUrl: SUPABASE_URL,
          supabaseKey: SUPABASE_SERVICE_ROLE_KEY,
          phone: guest.phone,
          payload
        });

        result.updated++;
        result.items.push({
          phone: guest.phone,
          status: "updated",
          iiko_customer_id: customer.id || null,
          balance: iiko.totalBalance
        });

        await sleep(250);
      } catch (error) {
        result.errors++;
        result.items.push({
          phone: guest.phone,
          status: "error",
          error: String(error.message || error)
        });
        await sleep(250);
      }
    }

    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json({
      ok: false,
      error: String(error.message || error)
    });
  }
};

function cleanSupabaseUrl(url) {
  return String(url || "").replace(/\/$/, "").replace(/\/rest\/v1$/, "");
}

async function getSupabaseGuests({ supabaseUrl, supabaseKey, limit, offset }) {
  const baseUrl = cleanSupabaseUrl(supabaseUrl);

  const url =
    `${baseUrl}/rest/v1/guests` +
    `?select=*` +
    `&phone=not.is.null` +
    `&order=id.asc` +
    `&offset=${offset}` +
    `&limit=${limit}`;

  const response = await fetch(url, {
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`,
      "Content-Type": "application/json"
    }
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(JSON.stringify(data));
  }

  return data;
}

async function updateGuest({ supabaseUrl, supabaseKey, phone, payload }) {
  const baseUrl = cleanSupabaseUrl(supabaseUrl);

  const response = await fetch(
    `${baseUrl}/rest/v1/guests?phone=eq.${encodeURIComponent(phone)}`,
    {
      method: "PATCH",
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        "Content-Type": "application/json",
        Prefer: "return=representation"
      },
      body: JSON.stringify(payload)
    }
  );

  const data = await response.json().catch(() => []);

  if (!response.ok) {
    throw new Error(JSON.stringify(data));
  }

  return data;
}

async function getIikoToken(apiLogin) {
  const response = await fetch("https://api-ru.iiko.services/api/v2/access_token", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ appId: process.env.IIKO_APP_ID, clientSecret: process.env.IIKO_CLIENT_SECRET, apiKey: apiLogin })
  });

  const raw = await response.text();
  let data = null;
  try {
    data = raw ? JSON.parse(raw) : null;
  } catch (_) {
    // iiko may return an HTML error page or malformed JSON.
  }

  if (!response.ok || !data || typeof data.token !== "string" || !data.token) {
    const reason = !raw
      ? "пустой ответ"
      : !data
        ? "ответ не в формате JSON"
        : data.errorDescription || data.message || data.error || "токен отсутствует";
    console.error("iiko sync token request failed", {
      status: response.status,
      reason: String(reason).slice(0, 300)
    });
    throw new Error(`Не удалось получить токен iiko (HTTP ${response.status}): ${String(reason).slice(0, 200)}`);
  }

  return data.token;
}

async function getIikoCustomerByPhone({ token, organizationId, phone }) {
  const normalizedPhone = normalizePhone(phone);

  const response = await fetch("https://api-ru.iiko.services/api/1/loyalty/iiko/customer/info", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      type: "phone",
      phone: normalizedPhone,
      organizationId
    })
  });

  const data = await response.json().catch(() => null);

  if (!response.ok || !data) {
    return {
      ok: false,
      error: data || `iiko error ${response.status}`
    };
  }

  const walletBalances = data.walletBalances || [];

  const totalBalance = walletBalances.reduce((sum, wallet) => {
    return sum + Number(wallet.balance || 0);
  }, 0);

  return {
    ok: true,
    customer: data,
    walletBalances,
    totalBalance
  };
}

function normalizePhone(phone) {
  let digits = String(phone || "").replace(/\D/g, "");

  if (digits.length === 11 && digits.startsWith("8")) {
    digits = "7" + digits.slice(1);
  }

  if (digits.length === 10) {
    digits = "7" + digits;
  }

  return digits ? `+${digits}` : "";
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
