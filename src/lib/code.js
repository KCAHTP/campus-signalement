// 32 caractères, sans I, O, 0, 1. Doit correspondre à la contrainte SQL.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function genererCode() {
  const octets = crypto.getRandomValues(new Uint8Array(8))
  return Array.from(octets, (o) => ALPHABET[o % 32]).join('')
}