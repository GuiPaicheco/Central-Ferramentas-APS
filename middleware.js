import { next } from '@vercel/functions'
import { canOpen, currentUser, toolForPath } from './server/access.js'

export const config = { runtime: 'nodejs' }

export default async function middleware(request) {
  let path
  try {
    path = decodeURIComponent(new URL(request.url).pathname).replace(/\/{2,}/g, '/')
    if (path === '/login.html' || path === '/api/access') return next()
    const user = await currentUser(request)
    const headers = { 'Cache-Control': 'private, no-store' }
    if (!user) return new Response(null, { status: 303, headers: { ...headers, Location: '/login.html' } })
    const isTool = path === '/ferramentas' || path.startsWith('/ferramentas/')
    const tool = path.startsWith('/assets/central-tool-01-') ? toolForPath('/ferramentas/01') : toolForPath(path)
    if ((isTool || tool) && !canOpen(user, tool)) {
      return new Response('Seu perfil não tem acesso a esta ferramenta.', { status: 403, headers })
    }
    return next({ headers })
  } catch (error) {
    console.error('Central middleware:', error.message)
    return new Response('Serviço de acesso temporariamente indisponível.', {
      status: 503, headers: { 'Cache-Control': 'private, no-store' },
    })
  }
}
