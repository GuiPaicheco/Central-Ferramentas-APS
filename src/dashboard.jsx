import { useState } from 'react'
import { ArrowUpRight, Blocks, Building2, Download, Globe, LayoutGrid, Monitor, Mail, Phone, Search, Settings, ShieldPlus } from 'lucide-react'
import { INTERNAL_SYSTEM, EXTERNAL_SYSTEM } from './tools'
import AccessManagement from './access-management'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'

const categories = {
  'Extens�o do Chrome': { icon: Blocks, color: 'extension', label: 'Extens�es do Chrome', action: 'Instalar extens�o' },
  'Aplicativo': { icon: Download, color: 'application', label: 'Aplicativos', action: 'Baixar aplicativo' },
  [INTERNAL_SYSTEM]: { icon: Monitor, color: 'website', label: INTERNAL_SYSTEM, action: 'Abrir na Central' },
  [EXTERNAL_SYSTEM]: { icon: Globe, color: 'external-system', label: EXTERNAL_SYSTEM, action: 'Abrir site externo' },
}

const emails = ['guilherme.paicheco@betim.mg.gov.br', 'valeriapf@betim.mg.gov.br', 'sms.daps.sistemasaps@betim.mg.gov.br']
const links = [
  ['e-SUS', 'https://esus.betim.mg.gov.br/'],
  ['SIGSS', 'http://sigss.betim.mg.gov.br/sigss/'],
  ...Array.from({ length: 3 }, () => ['que link boto aqui?', null]),
]

const steps = [
  [LayoutGrid, 'Escolha a ferramenta', 'Use a busca ou os filtros para encontrar a op��o desejada.'],
  [Download, 'Instale ou acesse', 'Siga as instru��es da extens�o, baixe o aplicativo ou abra o sistema web.'],
  [ShieldPlus, 'Entre no sistema', 'Quando solicitado, use suas credenciais institucionais.'],
]

const normalize = (value) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
const logos = Object.entries(import.meta.glob('./**/*.{png,webp,svg,jpg,jpeg,PNG,WEBP,SVG,JPG,JPEG}', { eager: true, import: 'default' }))
const isWhite = (name) => /branc|white|negativ/i.test(name)
const isBrand = (name) => /betim|prefeitura|logo|azul|branc/i.test(name)
const blueLogo = logos.find(([name]) => isBrand(name) && /azul|blue/i.test(name))?.[1]
  ?? logos.find(([name]) => isBrand(name) && !isWhite(name))?.[1]
const whiteLogo = logos.find(([name]) => isWhite(name))?.[1]

export function Brand({ inverse = false }) {
  const image = inverse ? whiteLogo : blueLogo
  if (image) return <img src={image} alt="Prefeitura de Betim" className="brand-logo" />
  if (!inverse) return <img src="https://servidor.betim.digital/logo/betim-logo.png" alt="Prefeitura de Betim" className="brand-logo" />
  return <span className="inline-flex items-center gap-2 font-bold"><Building2 size={24} aria-hidden="true" /> Prefeitura de Betim</span>
}

function ToolCard({ tool }) {
  const { icon: Icon, color, action } = categories[tool.category]
  const external = tool.category === EXTERNAL_SYSTEM
  const accessLinks = tool.links ?? (tool.url ? [{ label: action, url: tool.url }] : [])
  return (
    <Card className="flex flex-col rounded-xl transition hover:border-blue-300 hover:shadow-md">
      <CardHeader className="p-4 pb-2">
        <span className={`icon-tile ${color}`}><Icon size={20} aria-hidden="true" /></span>
        <CardTitle className="mt-3 text-base">{tool.name}</CardTitle>
        <p className="text-xs text-slate-600">{tool.category}</p>
        <p className="mt-2 text-sm text-slate-600">{tool.description}</p>
      </CardHeader>
      <CardContent className="mt-auto px-4 pb-4 pt-2">
        {accessLinks.length ? (
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {accessLinks.map(({ label, url }) => (
              <a key={url} className="inline-flex items-center gap-1 text-sm font-semibold text-blue-800" href={url} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>
                {label}<ArrowUpRight size={14} aria-hidden="true" />{external && <span className="sr-only"> (abre em nova aba)</span>}
              </a>
            ))}
          </div>
        ) : <span className="text-sm text-slate-600">Link de acesso: <a className="font-semibold text-blue-800 underline" href="#">link</a></span>}
      </CardContent>
    </Card>
  )
}

export default function Dashboard({ user, tools }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [expanded, setExpanded] = useState(false)
  const term = normalize(query.trim())
  const results = tools.filter((tool) =>
    (!category || tool.category === category) &&
    normalize(`${tool.name} ${tool.description} ${tool.category}`).includes(term)
  )
  const stats = [
    [LayoutGrid, 'extension', 'Ferramentas no cat�logo', tools.length],
    ...Object.entries(categories).map(([key, { icon, color, label }]) => [icon, color, label, tools.filter((tool) => tool.category === key).length]),
  ]

  return (
    <>
      <a href="#catalogo" className="sr-only focus:not-sr-only focus:block focus:p-3">Ir para o cat�logo</a>
      <header id="inicio" className="border-b border-slate-200 bg-white">
        <div className="shell flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
          <div className="flex items-center gap-3">
            <Brand />
            <div className="border-l border-slate-200 pl-3 text-xs">
              <p className="font-bold text-blue-950">Diretoria IV de Aten��o Prim�ria � Sa�de</p>
              <p className="text-slate-600">Secretaria Municipal de Sa�de</p>
            </div>
          </div>
          <nav aria-label="Navega��o principal" className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-blue-950">
            <a href="#inicio">In�cio</a><a href="#catalogo">Ferramentas</a><a href="#guia">Guia de instala��o</a><a href="#suporte">Suporte</a>
            {user.admin && <a href="#acessos">Gerenciar acessos</a>}
            <span aria-label="Perfil de acesso">{user.role}</span>
            <form method="post" action="/api/access?action=logout">
              <button type="submit" className="underline">Sair</button>
            </form>
          </nav>
        </div>
      </header>
      <main>
        <section className="hero text-white" aria-labelledby="titulo">
          <div className="shell grid items-center gap-8 py-12 md:grid-cols-[1.1fr_0.9fr] md:py-16">
            <div>
              <h1 id="titulo" className="max-w-lg text-4xl font-bold leading-tight tracking-tight md:text-5xl">Central de Ferramentas da APS</h1>
              <p className="mt-4 max-w-md text-blue-100">Extens�es do Chrome, aplicativos e sistemas internos e externos para as equipes da Aten��o Prim�ria � Sa�de de Betim.</p>
              <a href="#guia" className="mt-6 inline-flex rounded-lg bg-white px-4 py-3 text-sm font-bold text-blue-950 hover:bg-blue-50">Ver guia de instala��o</a>
            </div>
            <div className="hero-art hidden md:block" aria-hidden="true">
              <span className="art-shield"><ShieldPlus size={51} strokeWidth={1.4} /></span>
              <div className="art-monitor">
                <div className="art-toolbar"><i /><i /><i /></div>
                <div className="art-dashboard"><div className="art-bars"><i /><i /><i /><i /><i /></div><div className="art-lines"><i /><i /><i /></div></div>
              </div>
              <span className="art-extension"><Blocks size={34} strokeWidth={1.5} /></span>
              <div className="art-window">
                <div className="art-toolbar"><i /><i /><i /></div>
                <div className="art-window-body"><Blocks size={23} strokeWidth={1.7} /><div className="art-lines"><i /><i /></div></div>
              </div>
              <span className="art-gear"><Settings size={68} strokeWidth={1.5} /></span>
            </div>
          </div>
        </section>
        <div className="border-b border-slate-100 bg-white">
          <div className="shell grid grid-cols-2 gap-3 py-5 sm:grid-cols-3 lg:grid-cols-5">
            {stats.map(([Icon, color, label, count]) => (
              <div key={label} className="flex items-center gap-3 rounded-lg bg-slate-50 p-3">
                <span className={`icon-tile ${color}`}><Icon size={19} aria-hidden="true" /></span>
                <div><p className="text-xl font-bold leading-none text-blue-950">{count}</p><p className="mt-1 text-xs text-slate-600">{label}</p></div>
              </div>
            ))}
          </div>
        </div>
        <section id="catalogo" aria-labelledby="catalogo-titulo" className="shell py-9 md:py-12">
          <h2 id="catalogo-titulo" className="text-2xl font-bold tracking-tight text-blue-950">Cat�logo de ferramentas</h2>
          <p role="status" className="mb-4 mt-1 text-sm text-slate-600">{results.length} {results.length === 1 ? 'ferramenta encontrada' : 'ferramentas encontradas'}</p>
          <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Tipo de ferramenta">
              {[['', `Todas (${tools.length})`], ...Object.entries(categories).map(([key, value]) => [key, value.label])].map(([key, label]) => (
                <button key={key} type="button" aria-pressed={category === key} onClick={() => { setCategory(key); setExpanded(false) }} className="filter">{label}</button>
              ))}
            </div>
            <label className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 focus-within:ring-2 focus-within:ring-blue-600 lg:w-72">
              <Search size={17} className="shrink-0 text-slate-500" aria-hidden="true" />
              <span className="sr-only">Buscar ferramenta</span>
              <input type="search" placeholder="Buscar ferramenta..." value={query} onChange={(event) => { setQuery(event.target.value); setExpanded(false) }} className="min-h-10 min-w-0 flex-1 text-sm outline-none" />
            </label>
          </div>
          {results.length ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {(expanded ? results : results.slice(0, 12)).map((tool) => <ToolCard key={tool.id} tool={tool} />)}
              </div>
              {results.length > 12 && <div className="mt-5 text-center"><button className="filter" type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? 'Mostrar menos ferramentas' : 'Carregar mais ferramentas'}</button></div>}
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="font-semibold">Nenhuma ferramenta encontrada</p>
              <button type="button" className="mt-2 min-h-11 text-blue-800 underline" onClick={() => { setQuery(''); setCategory('') }}>Limpar busca e filtros</button>
            </div>
          )}
        </section>
        {user.admin && <AccessManagement />}
        <section id="guia" className="border-t border-slate-200 bg-white">
          <div className="shell py-8 md:py-10">
            <h2 className="mb-4 text-2xl font-bold text-blue-950">Como usar e instalar</h2>
            <ol className="grid gap-3 md:grid-cols-3">
              {steps.map(([Icon, title, description], index) => (
                <li key={title} className="flex gap-3 rounded-xl border border-slate-200 p-4">
                  <span className="icon-tile extension"><Icon size={19} aria-hidden="true" /></span>
                  <div><h3 className="text-sm font-bold">{index + 1}. {title}</h3><p className="mt-1 text-sm text-slate-600">{description}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>
      <footer id="suporte" className="bg-blue-950 text-white">
        <div className="shell grid gap-7 py-9 sm:grid-cols-2 lg:grid-cols-[1.1fr_0.8fr_1.6fr]">
          <div>
            <Brand inverse />
            <p className="mt-3 text-sm text-blue-100">Secretaria Municipal de Sa�de<br />Diretoria IV de Aten��o Prim�ria � Sa�de</p>
            <h2 className="mt-5 font-bold">Sobre o Site</h2>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-blue-100">A Central re�ne ferramentas e guias de instala��o para apoiar o trabalho das equipes da Aten��o Prim�ria � Sa�de de Betim.</p>
          </div>
          <div>
            <h2 className="font-bold">Links �teis</h2>
            <ul className="mt-3 grid gap-2 text-sm text-blue-100">
              {links.map(([name, url], index) => <li key={index}>{url ? <a className="hover:underline" href={url}>{name}</a> : name}</li>)}
            </ul>
          </div>
          <div>
            <h2 className="font-bold">Suporte T�cnico</h2>
            <ul className="mt-3 grid gap-2 text-sm text-blue-100">
              <li><a className="contact" href="tel:+553135123371"><Phone size={15} aria-hidden="true" />3512-3371</a></li>
              <li className="contact"><Phone size={15} aria-hidden="true" />3215-xxxx</li>
              {emails.map((email) => <li key={email}><a className="contact" href={`mailto:${email}`}><Mail size={15} aria-hidden="true" /><span className="break-all">{email}</span></a></li>)}
            </ul>
          </div>
        </div>
        <div className="shell">
          <div className="flex flex-col gap-2 border-t border-white/20 py-4 text-xs text-blue-100 md:flex-row md:items-baseline md:justify-between md:gap-6">
            <p>Prefeitura Municipal de Betim � Minas Gerais</p>
            <p className="md:text-right">Sugest�es? Envie um e-mail para o <a href="mailto:sms.daps.sistemasaps@betim.mg.gov.br" className="font-semibold underline underline-offset-2">Suporte T�cnico</a> com detalhes.</p>
          </div>
        </div>
      </footer>
    </>
  )
}
