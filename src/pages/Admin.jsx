import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const CATEGORIES = {
  electricite: 'Électricité',
  eau: 'Eau',
  salle: 'Salle dégradée',
  wifi: 'Wifi',
  eclairage: 'Éclairage',
  autre: 'Autre',
}

const STATUTS = [
  ['recu', 'Reçu'],
  ['en_cours', 'En cours'],
  ['resolu', 'Résolu'],
]

const BADGES = {
  recu: 'bg-amber-500/20 text-amber-300',
  en_cours: 'bg-sky-500/20 text-sky-300',
  resolu: 'bg-emerald-500/20 text-emerald-300',
}

const fmt = (d) =>
  new Date(d).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)

  async function connexion(e) {
    e.preventDefault()
    setErreur('')
    setEnvoi(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setErreur('Identifiants incorrects.')
    setEnvoi(false)
  }

  return (
    <main className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-4">
      <form onSubmit={connexion} className="w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold">Espace administration</h1>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          autoComplete="username"
          className="w-full rounded-lg bg-slate-800 p-3"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Mot de passe"
          autoComplete="current-password"
          className="w-full rounded-lg bg-slate-800 p-3"
        />
        {erreur && <p className="text-red-400 text-sm">{erreur}</p>}
        <button
          type="submit"
          disabled={envoi}
          className="w-full rounded-lg bg-emerald-600 py-3 font-semibold disabled:opacity-50"
        >
          {envoi ? 'Connexion...' : 'Se connecter'}
        </button>
      </form>
    </main>
  )
}

function Dashboard() {
  const [reports, setReports] = useState([])
  const [cat, setCat] = useState('')
  const [statut, setStatut] = useState('')
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState('')

  const charger = useCallback(async () => {
    setChargement(true)
    setErreur('')
    const { data, error } = await supabase
      .from('reports')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500)
    if (error) setErreur(`${error.code ?? ''} ${error.message}`.trim())
    else setReports(data)
    setChargement(false)
  }, [])

  useEffect(() => {
    charger()
  }, [charger])

  async function changer(id, status) {
    setErreur('')
    const { data, error } = await supabase
      .from('reports')
      .update({ status })
      .eq('id', id)
      .select()
      .single()
    if (error) return setErreur(`${error.code ?? ''} ${error.message}`.trim())
    // On remplace par la ligne renvoyée: elle contient les dates posées par le trigger.
    setReports((rs) => rs.map((r) => (r.id === id ? data : r)))
  }

  const visibles = reports.filter(
    (r) => (!cat || r.category === cat) && (!statut || r.status === statut)
  )
  const compte = (s) => reports.filter((r) => r.status === s).length

  return (
    <main className="min-h-screen bg-slate-900 text-white p-4">
      <div className="mx-auto w-full max-w-2xl space-y-5">
        <header className="flex items-center justify-between pt-4">
          <h1 className="text-2xl font-bold">Signalements</h1>
          <button
            onClick={() => supabase.auth.signOut()}
            className="text-sm text-slate-400 underline"
          >
            Déconnexion
          </button>
        </header>

        <div className="grid grid-cols-3 gap-2 text-center">
          {STATUTS.map(([val, nom]) => (
            <div key={val} className="rounded-lg bg-slate-800 p-3">
              <p className="text-2xl font-bold">{compte(val)}</p>
              <p className="text-xs text-slate-400">{nom}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            className="flex-1 rounded-lg bg-slate-800 p-2 text-sm"
          >
            <option value="">Toutes les catégories</option>
            {Object.entries(CATEGORIES).map(([v, n]) => (
              <option key={v} value={v}>{n}</option>
            ))}
          </select>
          <select
            value={statut}
            onChange={(e) => setStatut(e.target.value)}
            className="flex-1 rounded-lg bg-slate-800 p-2 text-sm"
          >
            <option value="">Tous les statuts</option>
            {STATUTS.map(([v, n]) => (
              <option key={v} value={v}>{n}</option>
            ))}
          </select>
          <button
            onClick={charger}
            className="rounded-lg bg-slate-700 px-3 text-sm"
          >
            Actualiser
          </button>
        </div>

        {erreur && <p className="text-red-400 text-sm break-words">{erreur}</p>}
        {chargement && <p className="text-slate-400 text-sm">Chargement...</p>}
        {!chargement && visibles.length === 0 && !erreur && (
          <p className="text-slate-400 text-sm">Aucun signalement.</p>
        )}

        <ul className="space-y-3">
          {visibles.map((r) => {
            const photo = r.photo_path
              ? supabase.storage.from('report-photos').getPublicUrl(r.photo_path).data.publicUrl
              : null
            return (
              <li key={r.id} className="rounded-xl bg-slate-800 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">
                      {CATEGORIES[r.category] ?? r.category} · {r.location}
                    </p>
                    <p className="text-xs text-slate-400">
                      {fmt(r.created_at)} ·{' '}
                      <span className="font-mono">{r.tracking_code}</span>
                    </p>
                  </div>
                  <span className={'rounded-full px-2 py-1 text-xs ' + BADGES[r.status]}>
                    {STATUTS.find(([v]) => v === r.status)?.[1]}
                  </span>
                </div>

                <p className="text-sm whitespace-pre-wrap">{r.description}</p>

                {photo && (
                  <a href={photo} target="_blank" rel="noreferrer">
                    <img
                      src={photo}
                      alt="Photo du problème"
                      loading="lazy"
                      className="max-h-40 rounded-lg"
                    />
                  </a>
                )}

                <div className="grid grid-cols-3 gap-2">
                  {STATUTS.map(([val, nom]) => (
                    <button
                      key={val}
                      onClick={() => changer(r.id, val)}
                      disabled={r.status === val}
                      className={
                        'rounded-lg py-2 text-sm font-semibold ' +
                        (r.status === val
                          ? 'bg-emerald-600'
                          : 'bg-slate-700 hover:bg-slate-600')
                      }
                    >
                      {nom}
                    </button>
                  ))}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </main>
  )
}

export default function Admin() {
  const [session, setSession] = useState(undefined) // undefined = vérification en cours

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_evt, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) {
    return (
      <main className="min-h-screen bg-slate-900 text-slate-400 flex items-center justify-center">
        Chargement...
      </main>
    )
  }
  return session ? <Dashboard /> : <Login />
}