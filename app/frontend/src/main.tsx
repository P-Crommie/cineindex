// OTel must be imported before React so the providers and instrumentation
// plugins are active for the full application lifetime.
import './telemetry/otel'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/styles/global.css'
import App from './App.tsx'
import { reportWebVitals } from './telemetry/webVitals'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Register web vitals callbacks after React mounts so the browser has a
// stable DOM to measure against. The web-vitals library fires each callback
// lazily (e.g. LCP fires on first user interaction or page hide).
reportWebVitals()
