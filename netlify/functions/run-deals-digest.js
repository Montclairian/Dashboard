import { getCooldownStatus } from './_digest-logic.js'

// This function must respond fast (it's a regular function, ~10s limit),
// so it never does the actual AI work itself. It only:
//   1. Cheaply checks whether we're in the cooldown window (just a cache read)
//   2. If not, kicks off the background function (fire-and-forget -- we
//      don't wait for it to finish, since it can take 30-60+ seconds)
//   3. Tells the frontend whether a fresh run just started, or was skipped
export default async (req) => {
  const cooldown = await getCooldownStatus()

  if (cooldown.inCooldown) {
    return new Response(
      JSON.stringify({
        skippedRebuild: true,
        cooldownMinutesLeft: cooldown.minutesLeft,
        ...cooldown.existing,
      }),
      { headers: { 'Content-Type': 'application/json' } }
    )
  }

  // Fire the background function and don't await its full completion --
  // background functions return immediately (202) while continuing to run.
  const siteUrl = new URL(req.url).origin
  fetch(`${siteUrl}/.netlify/functions/deals-digest-background`, { method: 'POST' })
    .then((r) => console.log('kicked off background digest, status:', r.status))
    .catch((e) => console.error('failed to kick off background digest:', e))

  return new Response(JSON.stringify({ started: true }), {
    headers: { 'Content-Type': 'application/json' },
  })
}
