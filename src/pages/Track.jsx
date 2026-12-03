import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { listPending } from '../lib/queue'

const CODE_OK = /^[A-HJ-NP-Z2-9]{8}$/

const CATEGORIES = {
  electricite: 'Électricité',
  eau: 'Eau',
  salle: 'Salle dégradée',
  wifi: 'Wifi',
  eclairage: 'Éclairage',
  autre: 'Autre',
}

const ETAPES = [
  ['recu', 'Reçu'],
  ['en_cours', 'En cours'],
  ['resolu', 'Résolu'],
]

const normaliser = (s) => s.toUpperCase().replace(/\s+/g, '')

async function estEnAttente(code) {
  try {
    return (await listPending()).some((i) => i.code === code)
  } catch {
    return false
  }
}

export default function Track() {
  const { code: codeUrl } = useParams()
  const [saisie, setSaisie] = useState(codeUrl ?? '')
  const [report, setReport] = useState(null)
  const [local, setLocal] = useState(false)
  const [erreur, setErreur] = useState('')
  const [chargement, setChargement] = useState(false)

  async function chercher(brut) {
    const code = normaliser(brut)
    setErreur(''); setReport(null); setLocal(false)

    if (!CODE_OK.test(code)) {
      return setErreur('Code invalide : 8 caractères, sans I, O, 0 ni 1.')
    }

    setChargement(true)
    try {
      const { data, error } = await supabase.rpc('get_report_by_code', { p_code: code })
      if (error) throw error
      if (data && data.length > 0) {
        setReport(data[0])
      } else if (await estEnAttente(code)) {
        setLocal(true)
      } else {
        setErreur('Aucun signalement avec ce code.')
      }
    } catch (e) {
      console.warn('Suivi:', e)
      if (await estEnAttente(code)) setLocal(true)
      else setErreur('Impossible de joindre le serveur. Vérifie ta connexion et réessaie.')
    } finally {
      setChargement(false)
    }
  }

  useEffect(() => {
    if (codeUrl) chercher(codeUrl)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codeUrl])

  const indexEtape = report ? ETAPES.findIndex(([v]) => v === report.status) : -1
  const photoUrl = report?.photo_path
    ? supabase.storage.from('report-photos').getPublicUrl(report.photo_path).data.publicUrl
    : null
  const fmt = (d) => new Date(d).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })

  return (
    <main className="min-h-screen bg-slate-900 text-white p-4">
      <div className="mx-auto w-full max-w-md space-y-5">
        <h1 className="text-2xl font-bold pt-4">Suivre un signalement</h1>

        <form
          onSubmit={(e) => { e.preventDefault(); chercher(saisie) }}
          className="space-y-3"
        >
          <input
            value={saisie}
            onChange={(e) => setSaisie(e.target.value)}
            maxLength={12}
            autoCapitalize="characters"
            autoComplete="off"
            placeholder="Ex : F7EPRGEX"
            className="w-full rounded-lg bg-slate-800 p-3 font-mono text-xl tracking-widest uppercase"
          />
          <button
            type="submit"
            disabled={chargement}
            className="w-full rounded-lg bg-emerald-600 py-3 font-semibold disabled:opacity-50"
          >
            {chargement ? 'Recherche...' : 'Voir le statut'}
          </button>
        </form>

        {erreur && <p className="text-red-400 text-sm">{erreur}</p>}

        {local && (
          <p className="rounded-lg bg-amber-500/20 p-3 text-amber-300 text-sm">
            Ce signalement est encore sur ton téléphone et n'est pas arrivé au serveur.
            Il partira dès que la connexion revient. Reviens ici ensuite.
          </p>
        )}

        {report && (
          <section className="rounded-xl bg-slate-800 p-4 space-y-4">
            <ol className="flex items-center justify-between">
              {ETAPES.map(([val, nom], i) => (
                <li key={val} className="flex flex-1 flex-col items-center text-center">
                  <span
                    className={
                      'h-4 w-4 rounded-full ' +
                      (i <= indexEtape ? 'bg-emerald-400' : 'bg-slate-600')
                    }
                  />
                  <span
                    className={
                      'mt-1 text-xs ' +
                      (i === indexEtape ? 'font-bold text-emerald-400' : 'text-slate-400')
                    }
                  >
                    {nom}
                  </span>
                </li>
              ))}
            </ol>

            <dl className="space-y-2 text-sm">
              <div>
                <dt className="text-slate-400">Catégorie</dt>
                <dd>{CATEGORIES[report.category] ?? report.category}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Lieu</dt>
                <dd>{report.location}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Description</dt>
                <dd className="whitespace-pre-wrap">{report.description}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Signalé le</dt>
                <dd>{fmt(report.created_at)}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Dernière mise à jour</dt>
                <dd>{fmt(report.updated_at)}</dd>
              </div>
            </dl>

            {photoUrl && (
              <img src={photoUrl} alt="Photo du problème" className="max-h-64 rounded-lg" />
            )}
          </section>
        )}

        <Link to="/" className="block text-center text-sm text-slate-400 underline">
          Signaler un problème
        </Link>
      </div>
    </main>
  )
}