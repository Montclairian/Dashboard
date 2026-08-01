import { useEffect, useState, useCallback } from 'react'
import Panel from './Panel.jsx'

const STORAGE_KEY = 'dashboard:ebay-searches'

export default function EbayTracker() {
  const [searches, setSearches] = useState([])
  const [newTerm, setNewTerm] = useState('')
  const [results, setResults] = useState({})
  const [loadingKey, setLoadingKey] = useState(null)

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) setSearches(JSON.parse(saved))
  }, [])

  const persist = (next) => {
    setSearches(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  const fetchOne = useCallback(async (term) => {
    setLoadingKey(term)
    try {
      const res = await fetch(`/.netlify/functions/get-ebay?q=${encodeURIComponent(term)}`)
      if (!res.ok) throw new Error('ebay fetch failed')
      const json = await res.json()
      setResults((prev) => ({ ...prev, [term]: { status: 'ready', item: json } }))
    } catch (e) {
      setResults((prev) => ({ ...prev, [term]: { status: 'error' } }))
    } finally {
      setLoadingKey(null)
    }
  }, [])

  const refreshAll = useCallback(() => {
    searches.forEach((term) => fetchOne(term))
  }, [searches, fetchOne])

  useEffect(() => {
    if (searches.length) refreshAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searches.length])

  const addSearch = () => {
    const term = newTerm.trim()
    if (!term || searches.includes(term)) return
    persist([...searches, term])
    setNewTerm('')
  }

  const removeSearch = (term) => {
    persist(searches.filter((s) => s !== term))
    setResults((prev) => {
      const next = { ...prev }
      delete next[term]
      return next
    })
  }

  return (
    <Panel title="eBay Watchlist" eyebrow="live" onRefresh={refreshAll} refreshing={!!loadingKey}>
      <div className="ebay-add-row">
        <input
          value={newTerm}
          onChange={(e) => setNewTerm(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addSearch()}
          placeholder="Item to track, e.g. Milwaukee M18 drill"
          className="ebay-input"
        />
        <button className="ebay-add-btn" onClick={addSearch}>Add</button>
      </div>

      {searches.length === 0 && (
        <p className="empty-state">No items tracked yet — add one above.</p>
      )}

      <div className="ebay-list">
        {searches.map((term) => {
          const r = results[term]
          return (
            <div className="ebay-item" key={term}>
              <div className="ebay-item-head">
                <span className="ebay-item-term">{term}</span>
                <button className="ebay-remove" onClick={() => removeSearch(term)} aria-label={`Remove ${term}`}>×</button>
              </div>
              {(!r || r.status === undefined) && loadingKey === term && (
                <span className="empty-state">Checking…</span>
              )}
              {r?.status === 'error' && <span className="error-state">Couldn't check this one.</span>}
              {r?.status === 'ready' && r.item && (
                <a href={r.item.url} target="_blank" rel="noreferrer" className="ebay-result">
                  <span className="ebay-result-price mono">${r.item.price}</span>
                  <span className="ebay-result-title">{r.item.title}</span>
                </a>
              )}
              {r?.status === 'ready' && !r.item && (
                <span className="empty-state">No active listings found.</span>
              )}
            </div>
          )
        })}
      </div>

      <style>{`
        .ebay-add-row { display: flex; gap: 8px; margin-bottom: 14px; }
        .ebay-input {
          flex: 1; background: var(--bg-panel-raised); border: 1px solid var(--border);
          border-radius: 8px; padding: 9px 11px; color: var(--text); font-size: 13px;
        }
        .ebay-add-btn {
          background: var(--amber-dim); color: var(--text); border: none; border-radius: 8px;
          padding: 0 16px; font-size: 13px; cursor: pointer;
        }
        .ebay-add-btn:hover { background: var(--amber); color: #1a1400; }
        .ebay-list { display: flex; flex-direction: column; gap: 12px; }
        .ebay-item { border-top: 1px solid var(--border); padding-top: 10px; }
        .ebay-item-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
        .ebay-item-term { font-size: 13px; color: var(--text-muted); }
        .ebay-remove {
          background: transparent; border: none; color: var(--text-muted); font-size: 16px;
          cursor: pointer; line-height: 1;
        }
        .ebay-remove:hover { color: var(--clay); }
        .ebay-result { display: flex; gap: 10px; align-items: baseline; text-decoration: none; }
        .ebay-result-price { color: var(--teal); font-size: 15px; font-weight: 600; }
        .ebay-result-title { color: var(--text); font-size: 13px; }
      `}</style>
    </Panel>
  )
}
