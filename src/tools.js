export const INTERNAL_SYSTEM = 'Sistemas Internos'
export const EXTERNAL_SYSTEM = 'Sistemas Externos'

// Internal tools use a route on this site, such as /ferramentas/nome.
// External tools use the full URL of the site that hosts them.
const categories = ['Extensão do Chrome', 'Aplicativo', INTERNAL_SYSTEM, 'Extensão do Chrome', 'Aplicativo', EXTERNAL_SYSTEM]

export const tools = Array.from({ length: 15 }, (_, index) => ({
  id: index + 1,
  name: `Ferramenta ${String(index + 1).padStart(2, '0')}`,
  description: index === 0 ? 'Perfil de risco por UBS com dados do GDI e do Painel de Monitoramento.' : 'Vou colocar uma ferramenta aqui',
  category: index === 0 ? INTERNAL_SYSTEM : categories[index % categories.length],
  url: index === 0 ? '/ferramentas/01/' : null,
}))

