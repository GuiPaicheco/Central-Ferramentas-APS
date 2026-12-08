const categories = ['Extensão do Chrome', 'Aplicativo', 'Sistema web']

export const tools = Array.from({ length: 15 }, (_, index) => ({
  id: index + 1,
  name: `Ferramenta ${String(index + 1).padStart(2, '0')}`,
  description: 'Vou colocar uma ferramenta aqui',
  category: categories[index % categories.length],
  url: null,
}))

