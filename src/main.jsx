import { createRoot } from 'react-dom/client'
import Dashboard from './dashboard'
import './styles.css'

const root = createRoot(document.getElementById('root'))

async function start() {
  try {
    const response = await fetch('/api/access?action=session')
    if (response.status === 401) {
      window.location.replace('/login.html?erro=acesso')
      return
    }
    if (!response.ok) throw new Error()
    const data = await response.json()
    root.render(<Dashboard {...data} />)
  } catch {
    root.render(<main className="shell py-10" role="alert">
      Serviço de acesso temporariamente indisponível. <a href="/" className="underline">Tentar novamente</a>
    </main>)
  }
}

start()
