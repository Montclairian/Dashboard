# Daily Dashboard

Weather, market indexes + BTC, an eBay item watchlist, and an AI-checked
Palmetto State Armory firearms-deals panel — all refreshable on demand. The
PSA panel only ever runs when you tap refresh (no automatic schedule), to
keep AI costs predictable.

## Running it locally

```
npm install
npm run dev
```

This runs the frontend, but the `/.netlify/functions/*` calls (market, eBay,
deals digest) won't work locally unless you also run them through the
Netlify CLI:

```
npm install -g netlify-cli
netlify dev
```

## Environment variables you'll need

Set these in Netlify's dashboard under Site settings → Environment variables
(same place you set things up for the recipe app):

- `ANTHROPIC_API_KEY` — your Anthropic API key, for the PSA firearms deals check
- `FINNHUB_API_KEY` — free account at finnhub.io, used for the S&P/Dow/Nasdaq
  quotes (via the SPY/DIA/QQQ ETFs, which track those indexes — most free
  stock APIs don't expose the raw index tickers, this is the standard
  workaround)
- `EBAY_CLIENT_ID` and `EBAY_CLIENT_SECRET` — free from developer.ebay.com,
  used to search the eBay Browse API for your tracked items

BTC pricing uses CoinGecko's free public endpoint and needs no key. Weather
uses the National Weather Service's free public endpoint and needs no key
either — it runs directly from your phone's browser using your location.

## Deploying

Same flow as the recipe app:
1. Push this folder to a GitHub repo
2. Connect that repo in Netlify
3. Add the environment variables above
4. Deploy

## About the PSA deals check

This panel is manual-only — there's no automatic schedule. Tapping refresh
calls `deals-digest-background.js`, a Netlify *background* function (not a
regular one), because a single web-search-backed AI call can take 20-30+
seconds — past the ~10 second limit regular Netlify functions get.
Background functions get up to 15 minutes instead, so it won't time out.

To keep costs predictable, refreshes are cooldown-limited server-side to
once every 20 minutes — clicking again sooner just shows the existing
cached result along with how many minutes are left. Each actual check does
cost a small Anthropic API call (it uses Haiku with a capped number of
searches to keep this cheap), unlike the other live panels (weather/market/
eBay), which are free direct API calls with no AI involved.

## A note on the eBay watchlist

Tracked search terms are saved on your device (not synced anywhere), same
approach as the recipe app's local-only data. Each search returns the
lowest-priced active listing matching that term.
