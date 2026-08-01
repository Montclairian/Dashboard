import { getStore } from '@netlify/blobs'

// IMPORTANT: this function only ever READS the cached digest. It never
// triggers an AI rebuild. That was the bug that caused runaway cost before --
// every failed page load was silently re-running all the AI calls. Building
// the digest now only happens from the scheduled 10am job or the manual
// "run-deals-digest" trigger (which itself has a cooldown).
export default async () => {
  const store = getStore('daily-dashboard')
  const digest = await store.get('latest-digest', { type: 'json' })

  if (!digest) {
    return new Response(
      JSON.stringify({ notReady: true }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )
  }

  return new Response(JSON.stringify(digest), {
    headers: { 'Content-Type': 'application/json' },
  })
}
