import './DayStrip.css'

// Simple time-of-day strip with a moving "now" marker, plus a caption
// showing when the PSA deals digest was last checked (manual-only now,
// no fixed schedule).
export default function DayStrip({ digestLastRun }) {
  const now = new Date()
  const hours = now.getHours() + now.getMinutes() / 60
  const pct = Math.min(100, Math.max(0, (hours / 24) * 100))

  return (
    <div className="day-strip">
      <div className="day-strip-track">
        <div className="day-strip-now" style={{ left: `${pct}%` }} title="Current time" />
      </div>
      {digestLastRun && (
        <div className="day-strip-caption mono">
          PSA deals last checked {digestLastRun}
        </div>
      )}
    </div>
  )
}
