// Free-tier note: real index tickers (^GSPC etc.) aren't available on most
// free stock APIs, so this uses the standard free-tier workaround of
// tracking the SPY / DIA / QQQ ETFs, which track the S&P 500, Dow, and
// Nasdaq 100 respectively and move in lockstep with the actual indexes.
const SYMBOLS = { sp500: 'SPY', dow: 'DIA', nasdaq: 'QQQ' }

async function getQuote(symbol) {
  const res = await fetch(
    `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${process.env.FINNHUB_API_KEY}`
  )
  if (!res.ok) throw new Error(`finnhub error for ${symbol}`)
  const data = await res.json()
  return { price: data.c, change: data.d, changePct: data.dp }
}

async function getBtc() {
  const res = await fetch(
    'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true'
  )
  if (!res.ok) throw new Error('coingecko error')
  const data = await res.json()
  return {
    price: data.bitcoin.usd,
    change: data.bitcoin.usd_24h_change,
    changePct: data.bitcoin.usd_24h_change,
  }
}

export default async () => {
  try {
    const [sp500, dow, nasdaq, btc] = await Promise.all([
      getQuote(SYMBOLS.sp500),
      getQuote(SYMBOLS.dow),
      getQuote(SYMBOLS.nasdaq),
      getBtc(),
    ])
    return new Response(JSON.stringify({ sp500, dow, nasdaq, btc }), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
