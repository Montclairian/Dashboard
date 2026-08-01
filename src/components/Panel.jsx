import './Panel.css'

export default function Panel({ title, eyebrow, onRefresh, refreshing, children }) {
  return (
    <section className="panel">
      <header className="panel-head">
        <div>
          {eyebrow && <div className="panel-eyebrow mono">{eyebrow}</div>}
          <h2>{title}</h2>
        </div>
        {onRefresh && (
          <button
            className={`refresh-btn ${refreshing ? 'spinning' : ''}`}
            onClick={onRefresh}
            aria-label={`Refresh ${title}`}
            title="Refresh"
          >
            ⟳
          </button>
        )}
      </header>
      <div className="panel-body">{children}</div>
    </section>
  )
}
