import { NextResponse } from 'next/server';

const CMC_URL = 'https://pro-api.coinmarketcap.com/v2/cryptocurrency/quotes/latest';
const SYMBOLS = ['SHIB', 'WETH'];

export async function GET() {
  const apiKey = process.env.CMC_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'CMC_API_KEY not configured' }, { status: 500 });
  }

  const url = `${CMC_URL}?symbol=${SYMBOLS.join(',')}&convert=USD`;
  const res = await fetch(url, {
    headers: { 'X-CMC_PRO_API_KEY': apiKey },
    next: { revalidate: 30 },
  });

  if (!res.ok) {
    return NextResponse.json({ error: `CMC returned ${res.status}` }, { status: 502 });
  }

  const json = await res.json();

  // Normalise to { symbol: { price, percent_change_1h, percent_change_24h } }
  const data: Record<string, { price: number; change1h: number; change24h: number }> = {};
  for (const sym of SYMBOLS) {
    const entry = json.data?.[sym]?.[0];
    if (!entry) continue;
    const q = entry.quote?.USD ?? {};
    data[sym] = {
      price:     q.price          ?? 0,
      change1h:  q.percent_change_1h  ?? 0,
      change24h: q.percent_change_24h ?? 0,
    };
  }

  return NextResponse.json(data);
}
