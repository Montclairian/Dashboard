import { useEffect, useState, useCallback } from 'react'
import Panel from './Panel.jsx'

const ROWS = [
  { key: 'sp500', label: 'S&P 500' },
  { key: 'dow', label: 'Dow' },
  { key: 'nasdaq', label: 'Nasdaq' },
  { key: 'btc', label: 'BTC/USD' },
]

export default function Market() {
  const [status, setStatus] = useState('loading')
  const [data, setData] = useState(null)

  const load = useCallback(async () => {
    setStatus('loading')
    try {
      const res = await fetch('/.netlify/functions/get-market')
      if (!res.ok) throw new Error('market fetch failed')
      const json = await res.json()
      setData(json)
      setStatus('ready')
    } catch (e) {
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <Panel title="Market" eyebrow="live" onRefresh={load} refreshing={status === 'loading'}>
      {status === 'loading' && !data && <p className="empty-state">Pulling latest prices…</p>}
      {status === 'error' && !data && (
        <p className="error-state">Couldn't load market data. Refresh to try again.</p>
      )}
      {data && (
        <div className="market-grid">
          {ROWS.map((row) => {
            const item = data[row.key]
            if (!item) return null
            const up = item.change >= 0
            return (
              <div className="market-row" key={row.key}>
                <span className="market-name">{row.label}</span>
                <span className="market-price mono">
                  {row.key === 'btc'
                    ? `$${item.price.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
                    : item.price.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </span>
                <span className={`market-change mono ${up ? 'up' : 'down'}`}>
                  {up ? '▲' : '▼'} {Math.abs(item.changePct).toFixed(2)}%
                </span>
              </div>
            )
          })}
        </div>
      )}
      <style>{`
        .market-grid { display: flex; flex-direction: column; gap: 10px; }
        .market-row { display: grid; grid-template-columns: 1fr auto auto; align-items: center; gap: 14px; }
        .market-name { font-size: 14px; color: var(--text); }
        .market-price { font-size: 14px; color: var(--text-muted); }
        .market-change { font-size: 13px; min-width: 64px; text-align: right; }
        .market-change.up { color: var(--teal); }
        .market-change.down { color: var(--clay); }
      `}</style>
    </Panel>
  )
}
