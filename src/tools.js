export const INTERNAL_SYSTEM = 'Sistemas Internos'
export const EXTERNAL_SYSTEM = 'Sistemas Externos'

// Internal tools use a route on this site, such as /ferramentas/nome.
// External tools use the full URL of the site that hosts them.
const categories = ['Extensão do Chrome', 'Aplicativo', INTERNAL_SYSTEM, 'Extensão do Chrome', 'Aplicativo', EXTERNAL_SYSTEM]

export const tools = Array.from({ length: 15 }, (_, index) => index === 1 ? {
  id: index + 1,
  name: 'Sistema de Gestão de Funcionários da Saúde',
  description: 'Centraliza o controle de férias e folgas dos profissionais da rede municipal de saúde de Betim e facilita o acompanhamento dos períodos programados.',
  category: EXTERNAL_SYSTEM,
  links: [
    { label: 'Produção', url: 'http://tecnologia/sgf' },
    { label: 'Homologação', url: 'https://sgfsbetim.vercel.app/' },
  ],
} : index === 2 ? {
  id: index + 1,
  name: 'Importador de Estoque de Vacinas',
  description: 'Importe o estoque inicial de imunobiológicos no SIGSS a partir da planilha da Rede de Frio de Betim e exporte a auditoria por lote.',
  category: INTERNAL_SYSTEM,
  url: '/ferramentas/estoque-vacinas/',
} : ({
  id: index + 1,
  name: index === 0 ? 'Planilha - Painel' : `Ferramenta ${String(index + 1).padStart(2, '0')}`,
  description: index === 0 ? 'Importe planilhas do GDI e do Painel de Monitoramento, reúna os dados de cada usuário em uma única linha, acompanhe os indicadores por UBS e equipe e exporte o recorte em Excel.' : 'Vou colocar uma ferramenta aqui',
  category: index === 0 ? INTERNAL_SYSTEM : categories[index % categories.length],
  url: index === 0 ? '/ferramentas/01/' : null,
}))

