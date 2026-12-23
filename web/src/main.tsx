import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './app.css'
import App from './App.tsx'

// A new deploy deletes the old hashed chunks, so an open tab can fail to load a section: reload it once.
window.addEventListener('vite:preloadError', (event) => {
  const last = Number(sessionStorage.getItem('chunk_reload_at'))
  if (Date.now() - last < 60_000) return
  event.preventDefault()
  sessionStorage.setItem('chunk_reload_at', String(Date.now()))
  window.location.reload()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
