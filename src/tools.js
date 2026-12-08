export const INTERNAL_SYSTEM = 'Sistemas Internos'
export const EXTERNAL_SYSTEM = 'Sistemas Externos'

// Internal tools use a route on this site, such as /ferramentas/nome.
// External tools use the full URL of the site that hosts them.
const categories = ['Extensão do Chrome', 'Aplicativo', INTERNAL_SYSTEM, 'Extensão do Chrome', 'Aplicativo', EXTERNAL_SYSTEM]

export const tools = Array.from({ length: 15 }, (_, index) => ({
  id: index + 1,
  name: index === 0 ? 'Planilha - Painel' : `Ferramenta ${String(index + 1).padStart(2, '0')}`,
  description: index === 0 ? 'Importe planilhas do GDI e do Painel de Monitoramento, reúna os dados de cada paciente em uma única linha, acompanhe os indicadores por UBS e equipe e exporte o recorte em Excel.' : 'Vou colocar uma ferramenta aqui',
  category: index === 0 ? INTERNAL_SYSTEM : categories[index % categories.length],
  url: index === 0 ? '/ferramentas/01/' : null,
}))

