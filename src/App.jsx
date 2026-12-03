import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'

export default function App() {
  const [etat, setEtat] = useState('Test en cours...')

  useEffect(() => {
    supabase.rpc('public_stats').then(({ data, error }) => {
      setEtat(
        error
          ? 'Erreur : ' + error.message
          : 'Supabase connecté (' + data.length + ' lignes)'
      )
    })
  }, [])

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-900 text-white p-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold">Campus Signalement</h1>
        <p className="mt-4 text-emerald-400">{etat}</p>
      </div>
    </main>
  )
}