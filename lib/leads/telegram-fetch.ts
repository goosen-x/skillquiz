import https from "https";
import { HttpsProxyAgent } from "https-proxy-agent";

// С прод-сервера api.telegram.org напрямую недоступен, поэтому запросы идут
// через HTTP-прокси из TELEGRAM_PROXY_URL (через запятую, с фолбэком).
// Без переменной работает обычный fetch. Тот же приём, что в pixeltool.

const REQUEST_TIMEOUT_MS = 15000;

function getProxyUrls(): string[] {
  const raw = process.env.TELEGRAM_PROXY_URL;
  if (!raw) return [];
  return raw
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean);
}

function fetchViaProxy(
  url: string,
  options: RequestInit,
  proxyUrl: string,
): Promise<Response> {
  const agent = new HttpsProxyAgent(proxyUrl);

  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const body = options.body as string | undefined;

    const req = https.request(
      {
        hostname: parsedUrl.hostname,
        port: 443,
        path: parsedUrl.pathname,
        method: options.method || "POST",
        headers: options.headers as Record<string, string>,
        agent,
        timeout: REQUEST_TIMEOUT_MS,
      },
      (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          resolve(new Response(data, { status: res.statusCode || 200 }));
        });
      },
    );

    req.setTimeout(REQUEST_TIMEOUT_MS, () => {
      req.destroy(new Error("Proxy request timeout"));
    });
    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });
}

export async function telegramFetch(
  url: string,
  options: RequestInit,
): Promise<Response> {
  const proxyUrls = getProxyUrls();
  if (proxyUrls.length === 0) {
    return fetch(url, { ...options, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  }

  for (let i = 0; i < proxyUrls.length; i++) {
    try {
      return await fetchViaProxy(url, options, proxyUrls[i]);
    } catch (error) {
      const proxyHost = proxyUrls[i].replace(/\/\/.*@/, "//***@");
      console.error(
        `[Telegram] Прокси ${i + 1}/${proxyUrls.length} (${proxyHost}) не сработал:`,
        (error as Error).message,
      );
      if (i === proxyUrls.length - 1) throw error;
    }
  }

  throw new Error("Все прокси недоступны");
}
