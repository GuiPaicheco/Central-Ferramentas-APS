import { OAuth2Client } from 'google-auth-library'
import { tools } from '../src/tools.js'
import {
  administrator, authorize, canOpen, currentUser, domain,
  isInstitutional, listAccessAccounts, normalizeEmail, saveAccessAccount, sessionHeader,
} from '../server/access.js'

const google = new OAuth2Client()
const headers = { 'Cache-Control': 'private, no-store' }
const json = (data, status = 200) => Response.json(data, { status, headers })
const redirect = (location, cookie) => new Response(null, {
  status: 303,
  headers: { ...headers, Location: location, ...(cookie ? { 'Set-Cookie': cookie } : {}) },
})

async function signIn(request) {
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    return json({ error: 'Formato inválido.' }, 415)
  }
  let credential
  try {
    credential = (await request.json())?.credential
  } catch {
    return redirect('/login.html?erro=login')
  }
  const audience = process.env.GOOGLE_CLIENT_ID
  if (typeof credential !== 'string' || !audience) return redirect('/login.html?erro=login')

  let account
  try {
    account = (await google.verifyIdToken({ idToken: credential, audience })).getPayload()
  } catch {
    return redirect('/login.html?erro=login')
  }

  const email = normalizeEmail(account?.email)
  if (account?.hd !== domain || account.email_verified !== true || !isInstitutional(email) || !account.sub) {
    return redirect('/login.html?erro=dominio', sessionHeader())
  }
  const identity = { email, sub: account.sub }
  if (!await authorize(identity)) return redirect('/login.html?erro=acesso', sessionHeader())
  return redirect('/', sessionHeader(identity))
}

async function handle(request) {
  const url = new URL(request.url)
  const action = url.searchParams.get('action')
  if (request.method === 'GET' && action === 'config') {
    return json({ clientId: process.env.GOOGLE_CLIENT_ID || '' })
  }
  if (request.method !== 'GET' && request.headers.get('origin') !== url.origin) {
    return json({ error: 'Origem inválida.' }, 403)
  }
  if (request.method === 'POST' && action === 'login') return signIn(request)
  if (request.method === 'POST' && action === 'logout') return redirect('/login.html', sessionHeader())

  const user = await currentUser(request)
  if (!user) return json({ error: 'Entre com uma conta autorizada.' }, 401)
  if (request.method === 'GET' && action === 'session') {
    return json({ user, tools: tools.filter((tool) => canOpen(user, tool)) })
  }
  if (action !== 'users') return json({ error: 'Operação inválida.' }, 404)
  if (!user.admin) return json({ error: 'Acesso restrito à administração.' }, 403)

  if (request.method === 'GET') return json(await listAccessAccounts())
  if (request.method !== 'POST') return json({ error: 'Método inválido.' }, 405)
  let input
  try {
    input = await request.json()
  } catch {
    return json({ error: 'Dados inválidos.' }, 400)
  }
  const email = normalizeEmail(input?.email)
  const { role, active } = input ?? {}
  if (!isInstitutional(email) || email.length > 254 || email === administrator ||
      !['APS', 'DAPS'].includes(role) || typeof active !== 'boolean') {
    return json({ error: 'Informe um e-mail institucional e um perfil válido. A conta administradora inicial é protegida.' }, 400)
  }
  await saveAccessAccount({ email, role, active })
  return json({ email, role, active })
}

export default {
  async fetch(request) {
    try {
      return await handle(request)
    } catch (error) {
      console.error('Central access:', error.message)
      return json({ error: 'Serviço de acesso temporariamente indisponível.' }, 503)
    }
  },
}
