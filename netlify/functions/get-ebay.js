async function getAppToken() {
  const creds = Buffer.from(
    `${process.env.EBAY_CLIENT_ID}:${process.env.EBAY_CLIENT_SECRET}`
  ).toString('base64')

  const res = await fetch('https://api.ebay.com/identity/v1/oauth2/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${creds}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials&scope=https://api.ebay.com/oauth/api_scope',
  })
  if (!res.ok) throw new Error('ebay auth failed')
  const data = await res.json()
  return data.access_token
}

export default async (req) => {
  const url = new URL(req.url)
  const q = url.searchParams.get('q')
  if (!q) {
    return new Response(JSON.stringify({ error: 'missing q param' }), { status: 400 })
  }

  try {
    const token = await getAppToken()
    const searchRes = await fetch(
      `https://api.ebay.com/buy/browse/v1/item_summary/search?q=${encodeURIComponent(q)}&limit=5&sort=price`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'X-EBAY-C-MARKETPLACE-ID': 'EBAY_US',
        },
      }
    )
    if (!searchRes.ok) throw new Error('ebay search failed')
    const data = await searchRes.json()
    const top = data.itemSummaries?.[0]

    if (!top) {
      return new Response(JSON.stringify(null), {
        headers: { 'Content-Type': 'application/json' },
      })
    }

    return new Response(
      JSON.stringify({
        title: top.title,
        price: top.price?.value,
        url: top.itemWebUrl,
      }),
      { headers: { 'Content-Type': 'application/json' } }
    )
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
