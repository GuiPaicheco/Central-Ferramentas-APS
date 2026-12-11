import { createHmac, timingSafeEqual } from 'node:crypto'
import { tools, INTERNAL_SYSTEM } from '../src/tools.js'

export const domain = 'betim.mg.gov.br'
export const administrator = 'guilherme.paicheco@betim.mg.gov.br'
export const sessionCookie = '__Host-central-session'
const lifetime = 8 * 60 * 60

export const normalizeEmail = (email) => typeof email === 'string' ? email.trim().toLowerCase() : ''
export const isInstitutional = (email) => /^[^@\s]+@betim\.mg\.gov\.br$/.test(email)

export function readCookie(request, name) {
  return request.headers.get('cookie')?.split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(name + '='))?.slice(name.length + 1)
}

function signature(payload) {
  const secret = process.env.CENTRAL_SESSION_SECRET
  if (!secret || secret.length < 32) throw new Error('CENTRAL_SESSION_SECRET ausente ou inválido')
  return createHmac('sha256', secret).update(payload).digest('base64url')
}

export function sessionHeader(identity) {
  let value = ''
  if (identity) {
    const payload = Buffer.from(JSON.stringify({
      ...identity, exp: Math.floor(Date.now() / 1000) + lifetime,
    })).toString('base64url')
    value = payload + '.' + signature(payload)
  }
  return `${sessionCookie}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${identity ? lifetime : 0}`
}

function readIdentity(request) {
  const value = readCookie(request, sessionCookie)
  if (!value) return null
  const [payload, mac, extra] = value.split('.')
  if (!payload || !mac || extra !== undefined) return null
  const actual = Buffer.from(mac)
  const expected = Buffer.from(signature(payload))
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null

  const identity = JSON.parse(Buffer.from(payload, 'base64url').toString())
  if (identity.exp <= Date.now() / 1000 || !isInstitutional(identity.email) || !identity.sub) return null
  return { email: identity.email, sub: identity.sub }
}

export async function accessStore({ method = 'GET', email, entry } = {}) {
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error('Supabase não configurado')
  const endpoint = new URL('/rest/v1/central_access', SUPABASE_URL)
  endpoint.searchParams.set('select', 'email,role,active')
  if (email) endpoint.searchParams.set('email', 'eq.' + email)
  if (method === 'GET') endpoint.searchParams.set('order', 'email')
  if (method === 'POST') endpoint.searchParams.set('on_conflict', 'email')
  const response = await fetch(endpoint, {
    method,
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: 'Bearer ' + SUPABASE_SERVICE_ROLE_KEY,
      'Content-Type': 'application/json',
      Prefer: method === 'POST' ? 'resolution=merge-duplicates,return=minimal' : 'return=minimal',
    },
    body: entry ? JSON.stringify(entry) : undefined,
    cache: 'no-store',
  })
  if (!response.ok) throw new Error('Falha no cadastro de acessos (' + response.status + ')')
  return method === 'GET' ? response.json() : undefined
}

export async function authorize(identity) {
  if (!identity) return null
  if (identity.email === administrator) return { email: identity.email, role: 'DAPS', admin: true }
  const [entry] = await accessStore({ email: identity.email })
  if (!entry?.active || !['APS', 'DAPS'].includes(entry.role)) return null
  return { email: identity.email, role: entry.role, admin: false }
}

export const currentUser = (request) => authorize(readIdentity(request))
export const canOpen = (user, tool) => Boolean(user && tool && (user.role === 'DAPS' || tool.audience === 'APS'))

export function toolForPath(path) {
  return tools.find(({ category, url }) => {
    if (category !== INTERNAL_SYSTEM || !url) return false
    const base = url.replace(/\/$/, '')
    return path === base || path.startsWith(base + '/')
  })
}
