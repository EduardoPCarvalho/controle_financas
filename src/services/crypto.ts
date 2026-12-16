// Criptografia com Web Crypto: PBKDF2 (SHA-256) deriva a chave da senha; AES-GCM cifra e autentica.
// A senha nunca é guardada; senha errada faz a decifragem falhar.
export const ITER = 310000
const enc = new TextEncoder(), dec = new TextDecoder()
export const b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s) }
export const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0))
export const randomSalt = () => crypto.getRandomValues(new Uint8Array(16))
export async function deriveKey(password: string, salt: Uint8Array, iter = ITER) {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt as BufferSource, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}
export async function encryptJSON(key: CryptoKey, obj: unknown) {
  const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj)))
  return { iv: b64(iv), data: b64(new Uint8Array(ct)) }
}
export async function decryptJSON(key: CryptoKey, p: { iv: string; data: string }) {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(p.iv) as BufferSource }, key, unb64(p.data) as BufferSource); return JSON.parse(dec.decode(pt))
}
export async function encryptWithPassword(password: string, obj: unknown) {
  const salt = randomSalt(); const key = await deriveKey(password, salt); return { salt: b64(salt), iter: ITER, ...await encryptJSON(key, obj) }
}
export async function decryptWithPassword(password: string, p: { salt: string; iter: number; iv: string; data: string }) {
  try { return await decryptJSON(await deriveKey(password, unb64(p.salt), p.iter), p) } catch { throw new Error('Senha incorreta ou arquivo corrompido.') }
}
