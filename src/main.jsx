import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowUpRight, Blocks, Globe, LayoutGrid, Monitor, Search } from 'lucide-react'
import { tools } from './tools'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import './styles.css'

const categoryStyles = {
  'Extensão do Chrome': { icon: Blocks, color: 'bg-indigo-50 text-indigo-700', label: 'Extensões', action: 'Instalar extensão' },
  'Aplicativo': { icon: Monitor, color: 'bg-emerald-50 text-emerald-800', label: 'Aplicativos', action: 'Baixar aplicativo' },
  'Sistema web': { icon: Globe, color: 'bg-sky-50 text-sky-800', label: 'Sistemas web', action: 'Acessar sistema' },
}

const normalize = (value) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

function ToolCard({ tool }) {
  const { icon: Icon, color, action } = categoryStyles[tool.category]
  return (
    <Card className="flex flex-col transition hover:border-blue-300 hover:shadow-md">
      <CardHeader>
        <div className="mb-4 flex items-center justify-between gap-3">
          <span className={`rounded-xl p-2.5 ${color}`}><Icon size={21} aria-hidden="true" /></span>
          <span className="text-xs font-medium text-slate-600">{tool.category}</span>
        </div>
        <CardTitle>{tool.name}</CardTitle>
        <p className="mt-1 text-sm text-slate-600">{tool.description}</p>
      </CardHeader>
      <CardContent className="mt-auto">
        <div className="flex items-center gap-2 border-t border-slate-100 pt-3 text-sm">
          {tool.url ? (
            <a className="inline-flex items-center gap-2 font-semibold text-blue-800" href={tool.url}>
              {action}<ArrowUpRight size={16} aria-hidden="true" />
            </a>
          ) : <span className="text-slate-500">Exemplo · sem link</span>}
        </div>
      </CardContent>
    </Card>
  )
}

function App() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const term = normalize(query.trim())
  const results = tools.filter((tool) =>
    (!category || tool.category === category) &&
    normalize(`${tool.name} ${tool.description} ${tool.category}`).includes(term)
  )

  return (
    <>
      <a href="#catalogo" className="sr-only focus:not-sr-only focus:block focus:p-3">Ir para o catálogo</a>
      <header className="border-b border-slate-200 bg-white">
        <div className="shell flex min-h-20 items-center gap-3 py-4">
          <img src="https://servidor.betim.digital/logo/betim-logo.png" alt="Prefeitura de Betim — Futuro para Todos" width="176" height="81" className="h-auto w-32 shrink-0 sm:w-44" />
          <div>
            
            <p className="text-xs text-slate-600">Diretoria IV de Atenção Primária à Saúde</p>
          </div>
        </div>
      </header>
      <main className="shell flex-1 pb-16 pt-7 md:pt-10">
        <section className="hero rounded-3xl px-6 py-10 text-white md:px-12 md:py-14" aria-labelledby="titulo">
          <h1 id="titulo" className="max-w-2xl text-4xl font-bold leading-tight tracking-tight md:text-6xl">
            Central de Ferramentas da APS
          </h1>
          <p className="mt-4 max-w-lg text-base text-blue-100 md:text-lg">
            Extensões do Chrome, aplicativos e sistemas web para as equipes da Atenção Primária à Saúde de Betim.
          </p>
        </section>

        <section id="catalogo" aria-labelledby="catalogo-titulo" className="mt-9 md:mt-12">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <h2 id="catalogo-titulo" className="text-2xl font-bold tracking-tight text-blue-950">Catálogo de ferramentas</h2>
            <label className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 focus-within:ring-2 focus-within:ring-blue-600 md:w-80">
              <Search size={19} className="shrink-0 text-slate-500" aria-hidden="true" />
              <span className="sr-only">Buscar ferramenta</span>
              <input type="search" placeholder="Buscar ferramenta" value={query} onChange={(event) => setQuery(event.target.value)} className="min-h-11 min-w-0 flex-1 bg-transparent text-sm outline-none" />
            </label>
          </div>
          <div className="my-5 flex flex-wrap gap-2" role="group" aria-label="Tipo de ferramenta">
            {[['', 'Todas'], ...Object.entries(categoryStyles).map(([key, value]) => [key, value.label])].map(([key, label]) => (
              <button key={key} type="button" aria-pressed={category === key} onClick={() => setCategory(key)} className="filter">
                {label}
              </button>
            ))}
          </div>
          <p role="status" className="mb-4 text-sm text-slate-600">
            {results.length} {results.length === 1 ? 'ferramenta' : 'ferramentas'}
          </p>
          {results.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((tool) => <ToolCard key={tool.id} tool={tool} />)}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <LayoutGrid className="mx-auto mb-3 text-slate-500" aria-hidden="true" />
              <p className="font-semibold">Nenhuma ferramenta encontrada</p>
              <button type="button" className="mt-2 min-h-11 font-medium text-blue-800 underline" onClick={() => { setQuery(''); setCategory('') }}>
                Limpar busca e filtros
              </button>
            </div>
          )}
        </section>
      </main>
      <footer className="border-t border-slate-200 bg-white">
        <div className="shell flex flex-col gap-2 py-7 text-sm text-slate-600 md:flex-row md:justify-between">
          <p className="font-semibold text-blue-950">Prefeitura Municipal de Betim · Minas Gerais</p>
          <p>Diretoria IV de Atenção Primária à Saúde</p>
        </div>
      </footer>
    </>
  )
}

createRoot(document.getElementById('root')).render(<App />)


