import { useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Report from './pages/Report'
import { flushQueue } from './lib/sync'
import Track from './pages/Track'
import Admin from './pages/Admin'

export default function App() {
  useEffect(() => {
    flushQueue()                                  // au chargement
    window.addEventListener('online', flushQueue) // au retour du réseau
    return () => window.removeEventListener('online', flushQueue)
  }, [])

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Report />} />
        <Route path="/suivi" element={<Track />} />
        <Route path="/suivi/:code" element={<Track />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>
    </BrowserRouter>
  )
}