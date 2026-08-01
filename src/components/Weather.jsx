import { useEffect, useState, useCallback } from 'react'
import Panel from './Panel.jsx'

function celsiusToF(c) {
  if (c === null || c === undefined) return null
  return Math.round((c * 9) / 5 + 32)
}

export default function Weather() {
  const [status, setStatus] = useState('loading') // loading | ready | error | needs-location
  const [today, setToday] = useState(null)
  const [tonight, setTonight] = useState(null)
  const [placeName, setPlaceName] = useState('')
  const [current, setCurrent] = useState(null) // { temp, feelsLike }

  const load = useCallback(async () => {
    setStatus('loading')
    try {
      const cached = localStorage.getItem('dashboard:coords')
      let coords = cached ? JSON.parse(cached) : null

      if (!coords) {
        coords = await new Promise((resolve, reject) => {
          if (!navigator.geolocation) return reject(new Error('no geolocation'))
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
            (err) => reject(err),
            { timeout: 8000 }
          )
        })
        localStorage.setItem('dashboard:coords', JSON.stringify(coords))
      }

      const pointsRes = await fetch(`https://api.weather.gov/points/${coords.lat},${coords.lon}`)
      if (!pointsRes.ok) throw new Error('points lookup failed')
      const points = await pointsRes.json()

      setPlaceName(
        points.properties?.relativeLocation?.properties?.city
          ? `${points.properties.relativeLocation.properties.city}, ${points.properties.relativeLocation.properties.state}`
          : ''
      )

      const forecastRes = await fetch(points.properties.forecast)
      if (!forecastRes.ok) throw new Error('forecast fetch failed')
      const forecast = await forecastRes.json()

      const periods = forecast.properties.periods
      setToday(periods[0] || null)
      setTonight(periods[1] || null)

      // Current temp + feels-like come from the nearest live observation
      // station, not the daily forecast (which only has highs/lows).
      try {
        const stationsRes = await fetch(points.properties.observationStations)
        const stationsData = await stationsRes.json()
        const stationUrl = stationsData.features?.[0]?.id
        if (stationUrl) {
          const obsRes = await fetch(`${stationUrl}/observations/latest`)
          const obs = await obsRes.json()
          const tempC = obs.properties?.temperature?.value
          const heatIndexC = obs.properties?.heatIndex?.value
          const windChillC = obs.properties?.windChill?.value
          const feelsC = heatIndexC ?? windChillC ?? tempC
          setCurrent({
            temp: celsiusToF(tempC),
            feelsLike: celsiusToF(feelsC),
          })
        }
      } catch (obsErr) {
        // Current conditions are a nice-to-have -- don't fail the whole
        // panel if just this part doesn't come through.
        setCurrent(null)
      }

      setStatus('ready')
    } catch (e) {
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <Panel title="Weather" eyebrow="live" onRefresh={load} refreshing={status === 'loading'}>
      {status === 'loading' && <p className="empty-state">Getting your forecast…</p>}
      {status === 'error' && (
        <p className="error-state">
          Couldn't load weather. Make sure location access is allowed, then refresh.
        </p>
      )}
      {status === 'ready' && today && (
        <div className="weather-body">
          {placeName && <div className="weather-place mono">{placeName}</div>}

          {current?.temp != null && (
            <div className="weather-current">
              <span className="weather-current-temp display">{current.temp}°</span>
              {current.feelsLike != null && current.feelsLike !== current.temp && (
                <span className="weather-current-feels mono">feels like {current.feelsLike}°</span>
              )}
            </div>
          )}

          <div className="weather-row">
            <div className="weather-block">
              <div className="weather-label mono">{today.name}</div>
              <div className="weather-main">
                {today.icon && (
                  <img className="weather-icon" src={today.icon} alt={today.shortForecast} width="46" height="46" />
                )}
                <div className="weather-temp display">{today.temperature}°{today.temperatureUnit}</div>
              </div>
              <div className="weather-desc">{today.shortForecast}</div>
            </div>
            {tonight && (
              <div className="weather-block">
                <div className="weather-label mono">{tonight.name}</div>
                <div className="weather-main">
                  {tonight.icon && (
                    <img className="weather-icon" src={tonight.icon} alt={tonight.shortForecast} width="46" height="46" />
                  )}
                  <div className="weather-temp display">{tonight.temperature}°{tonight.temperatureUnit}</div>
                </div>
                <div className="weather-desc">{tonight.shortForecast}</div>
              </div>
            )}
          </div>
        </div>
      )}
      <style>{`
        .weather-place { font-size: 11px; color: var(--text-muted); margin-bottom: 10px; }
        .weather-current { display: flex; align-items: baseline; gap: 10px; margin-bottom: 14px; }
        .weather-current-temp { font-size: 42px; font-weight: 700; color: var(--amber); }
        .weather-current-feels { font-size: 12px; color: var(--text-muted); }
        .weather-row { display: flex; gap: 24px; flex-wrap: wrap; }
        .weather-label { font-size: 11px; color: var(--amber); text-transform: uppercase; letter-spacing: 0.06em; }
        .weather-main { display: flex; align-items: center; gap: 8px; margin: 4px 0 2px; }
        .weather-icon { border-radius: 6px; }
        .weather-temp { font-size: 34px; font-weight: 600; margin: 0; }
        .weather-desc { font-size: 13px; color: var(--text-muted); }
      `}</style>
    </Panel>
  )
}
