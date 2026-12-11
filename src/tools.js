export const INTERNAL_SYSTEM = 'Sistemas Internos'
export const EXTERNAL_SYSTEM = 'Sistemas Externos'

// Internal tools use a route on this site, such as /ferramentas/nome.
// External tools use the full URL of the site that hosts them.
const categories = ['Extens�o do Chrome', 'Aplicativo', INTERNAL_SYSTEM, 'Extens�o do Chrome', 'Aplicativo', EXTERNAL_SYSTEM]

export const tools = Array.from({ length: 15 }, (_, index) => index === 1 ? {
  id: index + 1,
  audience: 'APS',
  name: 'Sistema de Gest�o de Funcion�rios da Sa�de',
  description: 'Centraliza o controle de f�rias e folgas dos profissionais da rede municipal de sa�de de Betim e facilita o acompanhamento dos per�odos programados.',
  category: EXTERNAL_SYSTEM,
  links: [
    { label: 'Produ��o', url: 'http://tecnologia/sgf' },
    { label: 'Homologa��o', url: 'https://sgfsbetim.vercel.app/' },
  ],
} : ({
  id: index + 1,
  audience: index === 0 ? 'DAPS' : 'APS',
  name: index === 0 ? 'Planilha - Painel' : `Ferramenta ${String(index + 1).padStart(2, '0')}`,
  description: index === 0 ? 'Importe planilhas do GDI e do Painel de Monitoramento, re�na os dados de cada usu�rio em uma �nica linha, acompanhe os indicadores por UBS e equipe e exporte o recorte em Excel.' : 'Vou colocar uma ferramenta aqui',
  category: index === 0 ? INTERNAL_SYSTEM : categories[index % categories.length],
  url: index === 0 ? '/ferramentas/01/' : null,
}))
