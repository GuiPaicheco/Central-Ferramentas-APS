import { useEffect, useState } from 'react'

async function requestUsers(entry) {
  const options = entry ? {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  } : undefined
  const response = await fetch('/api/access?action=users', options)
  if (response.status === 401) window.location.replace('/login.html?erro=acesso')
  const result = await response.json()
  if (!response.ok) throw new Error(result.error)
  return result
}

const controlClass = 'min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm'
const buttonClass = 'min-h-10 rounded-lg bg-blue-900 px-4 text-sm font-semibold text-white disabled:opacity-60'

function RoleSelect({ label, name = 'role', defaultValue = 'APS', disabled }) {
  return (
    <select aria-label={label} className={controlClass} name={name} defaultValue={defaultValue} disabled={disabled}>
      <option value="APS">APS</option>
      <option value="DAPS">DAPS</option>
    </select>
  )
}

export default function AccessManagement() {
  const [entries, setEntries] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let ignore = false
    requestUsers().then((result) => {
      if (!ignore) setEntries(result)
    }).catch((error) => {
      if (!ignore) setMessage(error.message)
    })
    return () => { ignore = true }
  }, [])

  async function save(event, existing) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const role = fields.get('role')
    const active = existing ? fields.get('active') === 'true' : true
    const email = existing?.email ?? fields.get('email')
    if (!existing && entries.some((entry) => entry.email === email.trim().toLowerCase())) {
      setMessage('Esta conta já está na lista. Atualize o cadastro na linha correspondente.')
      return
    }

    setBusy(true)
    setMessage('')
    try {
      const saved = await requestUsers({ email, role, active })
      setEntries((previous) => [...previous.filter((entry) => entry.email !== saved.email), saved]
        .sort((first, second) => first.email.localeCompare(second.email)))
      if (!existing) form.reset()
      setMessage('Acesso atualizado.')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section id="acessos" className="shell py-9" aria-labelledby="acessos-titulo">
      <h2 id="acessos-titulo" className="text-2xl font-bold text-blue-950">Gerenciar acessos</h2>
      <p className="mt-2 text-sm text-slate-600">Cadastre contas institucionais e defina quem pode usar as ferramentas da DAPS.</p>
      <p role="status" className="my-3 text-sm text-blue-950">{message || (entries === null ? 'Carregando acessos…' : '')}</p>
      {entries !== null && (
        <>
          <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => save(event)}>
            <label className="grid gap-1 text-sm font-semibold">
              E-mail institucional
              <input className={controlClass} name="email" type="email" required maxLength={254}
                placeholder="nome@betim.mg.gov.br" disabled={busy} />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              Perfil
              <RoleSelect label="Perfil da nova conta" disabled={busy} />
            </label>
            <button className={buttonClass} disabled={busy}>Adicionar acesso</button>
          </form>
          <ul className="mt-5 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
            {entries.map((entry) => (
              <li key={entry.email} className="p-3">
                <form key={entry.role + String(entry.active)} className="flex flex-wrap items-center gap-3" onSubmit={(event) => save(event, entry)}>
                  <span className="min-w-0 flex-1 break-all text-sm font-semibold">{entry.email}</span>
                  <RoleSelect label={'Perfil de ' + entry.email} defaultValue={entry.role} disabled={busy} />
                  <select aria-label={'Situação de ' + entry.email} className={controlClass} name="active"
                    defaultValue={String(entry.active)} disabled={busy}>
                    <option value="true">Ativo</option>
                    <option value="false">Revogado</option>
                  </select>
                  <button className={buttonClass} disabled={busy}>Salvar</button>
                </form>
              </li>
            ))}
            {!entries.length && <li className="p-3 text-sm text-slate-600">Nenhum acesso adicional cadastrado.</li>}
          </ul>
        </>
      )}
    </section>
  )
}
