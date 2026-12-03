import { supabase } from './supabase'
import { listPending, removePending } from './queue'

async function envoyer(item) {
  let photoPath = null

  if (item.photo) {
    const path = `${item.id}.jpg`
    const { error } = await supabase.storage
      .from('report-photos')
      .upload(path, item.photo, { contentType: 'image/jpeg' })
    // Si le fichier existe déjà, un essai précédent est passé: on continue.
    if (error && !/already exists/i.test(error.message)) throw error
    photoPath = path
  }

  const { error } = await supabase.from('reports').insert({
    tracking_code: item.code,
    category: item.category,
    location: item.location,
    description: item.description,
    photo_path: photoPath,
  })
  // 23505 = code déjà présent: le signalement est déjà arrivé, c'est un succès.
  if (error && error.code !== '23505') throw error
}

export const etat = { derniereErreur: '', reseau: false }

async function executer() {
  etat.derniereErreur = ''
  etat.reseau = false
  const items = await listPending()
  for (const item of items) {
    try {
      await envoyer(item)
      await removePending(item.id)
    } catch (e) {
      const msg = `${e.code ?? ''} ${e.message ?? String(e)}`.trim()
      etat.derniereErreur = msg
      etat.reseau = /failed to fetch|networkerror|load failed|network request failed/i.test(msg)
      console.warn('Envoi différé:', e)
      break
    }
  }
}

let courant = null
export function flushQueue() {
  if (!courant) courant = executer().finally(() => { courant = null })
  return courant
}