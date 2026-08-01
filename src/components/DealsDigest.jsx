import { useEffect, useState, useCallback, useRef } from 'react'
import Panel from './Panel.jsx'

const POLL_INTERVAL_MS = 5000
const MAX_POLLS = 10 // ~50 seconds of polling before giving up and asking them to check back

export default function DealsDigest({ onLastRun }) {
  const [status, setStatus] = useState('loading') // loading | ready | not-ready | error | generating
  const [digest, setDigest] = useState(null)
  const [note, setNote] = useState(null)
  const pollTimer = useRef(null)
  const pollCount = useRef(0)

  const load = useCallback(async () => {
    try {
      const res = await fetch('/.netlify/functions/get-deals-digest')
      if (!res.ok) throw new Error('digest fetch failed')
      const json = await res.json()

      if (json?.notReady) {
        setStatus('not-ready')
        return null
      }

      setDigest(json)
      if (json?.generatedAt && onLastRun) {
        onLastRun(new Date(json.generatedAt).toLocaleString('en-US', {
          month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
        }))
      }
      setStatus('ready')
      return json
    } catch (e) {
      setStatus('error')
      return null
    }
  }, [onLastRun])

  useEffect(() => {
    load()
    return () => clearTimeout(pollTimer.current)
  }, [load])

  const pollForFreshResult = useCallback((previousGeneratedAt) => {
    pollCount.current = 0
    const tick = async () => {
      pollCount.current += 1
      const json = await load()
      if (json && json.generatedAt !== previousGeneratedAt) {
        setNote(null)
        return // got a fresh result, stop polling
      }
      if (pollCount.current >= MAX_POLLS) {
        setNote("Still working on it -- this can take up to a minute. Check back shortly, or refresh again.")
        setStatus('ready')
        return
      }
      pollTimer.current = setTimeout(tick, POLL_INTERVAL_MS)
    }
    pollTimer.current = setTimeout(tick, POLL_INTERVAL_MS)
  }, [load])

  const forceRefresh = useCallback(async () => {
    setStatus('generating')
    setNote(null)
    const previous = digest?.generatedAt
    try {
      const res = await fetch('/.netlify/functions/run-deals-digest', { method: 'POST' })
      if (!res.ok) throw new Error('trigger failed')
      const json = await res.json()

      if (json?.skippedRebuild) {
        setDigest(json)
        setNote(`Already refreshed recently -- try again in about ${json.cooldownMinutesLeft} min.`)
        setStatus('ready')
        return
      }

      setNote('Checking today\'s PSA deals…')
      pollForFreshResult(previous)
    } catch (e) {
      setStatus('error')
    }
  }, [digest, pollForFreshResult])

  return (
    <Panel
      title="PSA Firearm Deals"
      eyebrow="tap refresh to check"
      onRefresh={forceRefresh}
      refreshing={status === 'loading' || status === 'generating'}
    >
      {status === 'loading' && !digest && <p className="empty-state">Loading…</p>}
      {status === 'not-ready' && (
        <p className="empty-state">Not checked yet -- tap refresh to see today's PSA firearm deals.</p>
      )}
      {status === 'error' && !digest && (
        <p className="error-state">Couldn't load the digest. Try refreshing.</p>
      )}
      {note && <p className="empty-state">{note}</p>}
      {digest && (
        <div className="digest-sections">
          <div className="digest-block">
            {digest.psaFirearms?.length ? (
              <ul className="digest-list">
                {digest.psaFirearms.map((h, i) => <li key={i}>{h}</li>)}
              </ul>
            ) : (
              <p className="empty-state">No complete-firearm deals found today.</p>
            )}
          </div>
        </div>
      )}
      <style>{`
        .digest-sections { display: flex; flex-direction: column; gap: 16px; }
        .digest-block { padding-top: 0; }
        .digest-list { margin: 0; padding-left: 18px; font-size: 13.5px; line-height: 1.55; }
        .digest-list li { margin-bottom: 3px; }
      `}</style>
    </Panel>
  )
}
