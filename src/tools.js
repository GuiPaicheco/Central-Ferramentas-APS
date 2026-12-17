export const INTERNAL_SYSTEM = 'Sistemas Internos'
export const EXTERNAL_SYSTEM = 'Sistemas Externos'

// Use uma rota local para ferramentas internas e uma URL completa para ferramentas externas.
// Quando houver vários destinos, use links com rótulos, como no cadastro do SGF.
export const tools = [
  {
    id: 1,
    name: 'Planilha - Painel',
    description: 'Importe planilhas do GDI e do Painel de Monitoramento, reúna os dados de cada usuário em uma única linha, acompanhe os indicadores por UBS e equipe e exporte o recorte em Excel.',
    category: INTERNAL_SYSTEM,
    url: '/ferramentas/01/',
  },
  {
    id: 2,
    name: 'Sistema de Gestão de Funcionários da Saúde',
    description: 'Centraliza o controle de férias e folgas dos profissionais da rede municipal de saúde de Betim e facilita o acompanhamento dos períodos programados.',
    category: EXTERNAL_SYSTEM,
    links: [
      { label: 'Produção', url: 'http://tecnologia/sgf' },
      { label: 'Homologação', url: 'https://sgfsbetim.vercel.app/' },
    ],
  },
  {
    id: 3,
    name: 'Importador de Estoque de Vacinas',
    description: 'Importe o estoque inicial de imunobiológicos no SIGSS a partir da planilha da Rede de Frio de Betim e exporte a auditoria por lote.',
    category: INTERNAL_SYSTEM,
    url: '/ferramentas/estoque-vacinas/',
  },

  {
    id: 4,
    name: 'Planilha - CEP',
    description: 'Consulte os CEPs de uma planilha ou lista e copie o tipo e o nome do logradouro para o Excel.',
    category: INTERNAL_SYSTEM,
    url: '/ferramentas/04/',
  },

  /*
  Quando uma ferramenta estiver pronta, mova seu cadastro para cima deste bloco.
  Preserve o ID e preencha o nome, a descrição, a categoria e o endereço de acesso.

  {
    id: 5,
    name: 'Ferramenta 05',
    description: 'Vou colocar uma ferramenta aqui',
    category: 'Aplicativo',
    url: null,
  },
  {
    id: 6,
    name: 'Ferramenta 06',
    description: 'Vou colocar uma ferramenta aqui',
    category: EXTERNAL_SYSTEM,
    url: null,
  },
  {
    id: 7,
    name: 'Ferramenta 07',
    description: 'Vou colocar uma ferramenta aqui',
    category: 'Extensão do Chrome',
    url: null,
  },
  {
    id: 8,
    name: 'Ferramenta 08',
    description: 'Vou colocar uma ferramenta aqui',
    category: 'Aplicativo',
    url: null,
  },
  {
    id: 9,
    name: 'Ferramenta 09',
    description: 'Vou colocar uma ferramenta aqui',
    category: INTERNAL_SYSTEM,
    url: null,
  },
  {
    id: 10,
    name: 'Ferramenta 10',
    description: 'Vou colocar uma ferramenta aqui',
    category: 'Extensão do Chrome',
    url: null,
  },
  {
    id: 11,
    name: 'Ferramenta 11',
    description: 'Vou colocar uma ferramenta aqui',
    category: 'Aplicativo',
    url: null,
  },
  {
    id: 12,
    name: 'Ferramenta 12',
    description: 'Vou colocar uma ferramenta aqui',
    category: EXTERNAL_SYSTEM,
    url: null,
  },
  {
    id: 13,
    name: 'Ferramenta 13',
    description: 'Vou colocar uma ferramenta aqui',
    category: 'Extensão do Chrome',
    url: null,
  },
  {
    id: 14,
    name: 'Ferramenta 14',
    description: 'Vou colocar uma ferramenta aqui',
    category: 'Aplicativo',
    url: null,
  },
  {
    id: 15,
    name: 'Ferramenta 15',
    description: 'Vou colocar uma ferramenta aqui',
    category: INTERNAL_SYSTEM,
    url: null,
  },
  */
]
