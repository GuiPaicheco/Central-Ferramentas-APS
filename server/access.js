import postgres from 'postgres'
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

let database

function connection() {
  const url = process.env.CENTRAL_DATABASE_URL
  if (!url) throw new Error('Banco da Central não configurado')
  database ??= postgres(url, {
    ssl: 'verify-full',
    prepare: false,
    max: 2,
    idle_timeout: 20,
    connect_timeout: 10,
  })
  return database
}

export async function listAccessAccounts() {
  const sql = connection()
  return sql`select email, role, active from central_aps.access_accounts order by email`
}

export async function saveAccessAccount({ email, role, active }) {
  const sql = connection()
  await sql`
    insert into central_aps.access_accounts (email, role, active)
    values (${email}, ${role}, ${active})
    on conflict (email) do update set role = excluded.role, active = excluded.active
  `
}

export async function authorize(identity) {
  if (!identity) return null
  if (identity.email === administrator) return { email: identity.email, role: 'DAPS', admin: true }
  const sql = connection()
  const [entry] = await sql`
    select role, active from central_aps.access_accounts where email = ${identity.email}
  `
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
