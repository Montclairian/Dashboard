import { buildDigest } from './_digest-logic.js'

// Manual-only now -- no `config.schedule` here anymore. This only runs when
// triggered by run-deals-digest.js (the refresh button on the Deals panel).
// Still a background function (not regular) because a single web-search
// call can take 20-30+ seconds, past the ~10s limit regular functions get.
export default async () => {
  console.log('deals-digest-background: starting build')
  try {
    const digest = await buildDigest()
    console.log('deals-digest-background: finished, generatedAt =', digest.generatedAt)
  } catch (e) {
    console.error('deals-digest-background: FAILED', e)
  }
  return new Response('ok')
}
