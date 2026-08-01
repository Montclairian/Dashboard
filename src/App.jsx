import { useState } from 'react'
import DayStrip from './components/DayStrip.jsx'
import Weather from './components/Weather.jsx'
import Market from './components/Market.jsx'
import EbayTracker from './components/EbayTracker.jsx'
import DealsDigest from './components/DealsDigest.jsx'
import './App.css'

export default function App() {
  const [digestLastRun, setDigestLastRun] = useState(null)

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <div className="app-eyebrow mono">daily dashboard</div>
          <h1>Good to see you.</h1>
        </div>
      </header>

      <DayStrip digestLastRun={digestLastRun} />

      <main className="app-main">
        <Weather />
        <Market />
        <DealsDigest onLastRun={setDigestLastRun} />
        <EbayTracker />
      </main>
    </div>
  )
}
