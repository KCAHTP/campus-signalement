import { useState } from 'react'
import imageCompression from 'browser-image-compression'
import { genererCode } from '../lib/code'
import { addPending, isPending } from '../lib/queue'
import { flushQueue, etat } from '../lib/sync'
import { Link } from 'react-router-dom'

const CATEGORIES = [
  ['electricite', 'Électricité'],
  ['eau', 'Eau'],
  ['salle', 'Salle dégradée'],
  ['wifi', 'Wifi'],
  ['eclairage', 'Éclairage'],
  ['autre', 'Autre'],
]

export default function Report() {
  const [categorie, setCategorie] = useState('')
  const [lieu, setLieu] = useState('')
  const [description, setDescription] = useState('')
  const [photo, setPhoto] = useState(null)
  const [apercu, setApercu] = useState(null)
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState('')
  const [resultat, setResultat] = useState(null)

  function choisirPhoto(e) {
    const fichier = e.target.files?.[0]
    if (!fichier) return
    setPhoto(fichier)
    setApercu(URL.createObjectURL(fichier))
  }

  function reinitialiser() {
    if (apercu) URL.revokeObjectURL(apercu)
    setCategorie(''); setLieu(''); setDescription('')
    setPhoto(null); setApercu(null); setErreur(''); setResultat(null)
  }

  async function soumettre(e) {
    e.preventDefault()
    setErreur('')

    // Mêmes limites que les contraintes SQL, sinon le serveur refusera.
    if (!categorie) return setErreur('Choisis une catégorie.')
    if (lieu.trim().length < 2 || lieu.trim().length > 120)
      return setErreur('Le lieu doit faire entre 2 et 120 caractères.')
    if (description.trim().length < 5 || description.trim().length > 1000)
      return setErreur('La description doit faire entre 5 et 1000 caractères.')

    setEnvoi(true)
    try {
      let blob = null
      if (photo) {
        blob = await imageCompression(photo, {
          maxSizeMB: 0.2,
          maxWidthOrHeight: 1280,
          useWebWorker: true,
          fileType: 'image/jpeg',
        })
      }
      const item = {
        id: crypto.randomUUID(),
        code: genererCode(),
        category: categorie,
        location: lieu.trim(),
        description: description.trim(),
        photo: blob,
      }
      await addPending(item)   // 1. on sauvegarde localement d'abord
      await flushQueue()       // 2. on tente l'envoi
      setResultat({
        code: item.code,
        enAttente: await isPending(item.id),
        erreurTech: etat.reseau ? '' : etat.derniereErreur,
      })
    } catch (err) {
      console.error(err)
      setErreur("Une erreur est survenue. Réessaie.")
    } finally {
      setEnvoi(false)
    }
  }

  if (resultat) {
    return (
      <main className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-6">
        <div className="w-full max-w-md text-center">
          <h1 className="text-2xl font-bold">Signalement enregistré</h1>
          <p className="mt-6 text-slate-300">Ton code de suivi :</p>
          <p className="mt-2 text-4xl font-mono font-bold tracking-widest text-emerald-400">
            {resultat.code}
          </p>
          <p className="mt-4 text-sm text-slate-400">
            Note-le ou fais une capture d'écran. Il te permet de suivre l'état du problème.
          </p>
          <Link
            to={`/suivi/${resultat.code}`}
            className="mt-4 block text-emerald-400 underline text-sm"
          >
            Voir le statut de ce signalement
          </Link>
          {resultat.enAttente && (
            <>
              <p className="mt-6 rounded-lg bg-amber-500/20 p-3 text-amber-300 text-sm">
                Pas de réseau pour l'instant. Ton signalement est gardé sur ton téléphone
                et partira tout seul dès que la connexion revient. Garde cette page ouverte
                ou reviens sur le site plus tard.
              </p>
              {resultat.erreurTech && (
                <p className="mt-2 text-xs font-mono text-red-400 break-words">
                  {resultat.erreurTech}
                </p>
              )}
            </>
          )}
          <button
            onClick={reinitialiser}
            className="mt-8 w-full rounded-lg bg-emerald-600 py-3 font-semibold"
          >
            Nouveau signalement
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-slate-900 text-white p-4">
      <form onSubmit={soumettre} className="mx-auto w-full max-w-md space-y-5">
        <h1 className="text-2xl font-bold pt-4">Signaler un problème</h1>

        <Link to="/suivi" className="block text-sm text-slate-400 underline">
          J'ai déjà un code de suivi
        </Link>

        <div>
          <label className="block mb-1 text-sm text-slate-300">Catégorie</label>
          <select
            value={categorie}
            onChange={(e) => setCategorie(e.target.value)}
            className="w-full rounded-lg bg-slate-800 p-3"
          >
            <option value="">Choisir...</option>
            {CATEGORIES.map(([val, nom]) => (
              <option key={val} value={val}>{nom}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block mb-1 text-sm text-slate-300">Lieu précis</label>
          <input
            value={lieu}
            onChange={(e) => setLieu(e.target.value)}
            maxLength={120}
            placeholder="Ex : Amphi 500, bloc B, 2e étage"
            className="w-full rounded-lg bg-slate-800 p-3"
          />
        </div>

        <div>
          <label className="block mb-1 text-sm text-slate-300">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={1000}
            rows={4}
            placeholder="Décris le problème en une ou deux phrases."
            className="w-full rounded-lg bg-slate-800 p-3"
          />
        </div>

        <div>
          <label className="block mb-1 text-sm text-slate-300">Photo (facultative)</label>
          <input
            type="file"
            accept="image/*"
            onChange={choisirPhoto}
            className="w-full text-sm text-slate-300"
          />
          {apercu && (
            <img src={apercu} alt="Aperçu" className="mt-3 max-h-48 rounded-lg" />
          )}
        </div>

        {erreur && <p className="text-red-400 text-sm">{erreur}</p>}

        <button
          type="submit"
          disabled={envoi}
          className="w-full rounded-lg bg-emerald-600 py-3 font-semibold disabled:opacity-50"
        >
          {envoi ? 'Envoi...' : 'Envoyer le signalement'}
        </button>
      </form>
    </main>
  )
}