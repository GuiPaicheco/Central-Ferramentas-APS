export const sources = {
  gdi: 'GDI · Cadastro de pacientes',
  children: 'Desenvolvimento infantil',
  pregnancy: 'Gestante e puérpera',
  diabetes: 'Pessoa com diabetes',
  hypertension: 'Pessoa com hipertensão',
  seniors: 'Pessoa idosa',
  women: 'Mulher · Prevenção do câncer',
}

export const metrics = {
  gdi: 'Cadastrados', seniors: 'Idosos', children: 'Crianças',
  pregnancy: 'Gestantes / puérperas', hypertension: 'HAS',
  diabetes: 'Diabéticos', women: 'Mulheres de 25 a 64 anos',
  homeCare: 'Domiciliados / acamados',
}

export const columns = {
  name: 'Paciente', cpf: 'CPF', cns: 'CNS', birth: 'Nascimento',
  unit: 'UBS', team: 'Equipe', ...metrics, review: 'Vinculação',
}

export const aliases = {
  name: ['nome', 'paciente', 'nome paciente', 'nome do paciente', 'nome cidadao', 'nome do cidadao', 'nome usuario', 'nome do usuario', 'nome completo'],
  cpf: ['cpf', 'cpf paciente', 'cpf do paciente', 'cpf cidadao', 'numero cpf', 'nu cpf'],
  cns: ['cns', 'cns paciente', 'cns do paciente', 'cartao sus', 'cartao nacional de saude', 'numero cns', 'nu cns'],
  birth: ['nascimento', 'data nascimento', 'data de nascimento', 'dt nascimento'],
  age: ['idade', 'idade anos', 'idade em anos'],
  unit: ['ubs', 'cnes', 'unidade', 'unidade de saude', 'estabelecimento', 'estabelecimento de saude', 'nome estabelecimento', 'nome da unidade'],
  team: ['equipe', 'ine', 'nome equipe', 'nome da equipe', 'equipe de saude'],
  homeCare: ['domiciliado acamado', 'domiciliado ou acamado', 'domiciliado acamado indicador'],
  domiciled: ['domiciliado', 'domiciliada', 'paciente domiciliado'],
  bedridden: ['acamado', 'acamada', 'paciente acamado'],
  pregnant: ['gestante', 'gestacao', 'esta gestante', 'gravida'],
}

export const mappingLabels = {
  ...columns, age: 'Idade (anos)', homeCare: 'Domiciliado ou acamado',
  domiciled: 'Domiciliado', bedridden: 'Acamado', pregnant: 'Gestação ativa (se disponível)',
}
const clean = value => String(value ?? '').trim()
export const normalize = value => clean(value).normalize('NFD').replace(/\p{Diacritic}/gu, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

export function suggestMapping(row) {
  const headers = row.map(normalize)
  return Object.fromEntries(Object.entries(aliases).map(([key, names]) => [
    key, names.map(name => headers.indexOf(name)).find(index => index >= 0) ?? -1,
  ]))
}

export function findHeader(rows) {
  let best = { index: 0, score: 0 }
  rows.slice(0, 40).forEach((row, index) => {
    const mapping = suggestMapping(row)
    const score = Object.values(mapping).filter(value => value >= 0).length
    if (score > best.score && ['name', 'cpf', 'cns'].some(key => mapping[key] >= 0)) best = { index, score }
  })
  return best.index
}

function identifier(value, length) {
  const raw = clean(value)
  if (!/^[\d\s.\-/]+$/.test(raw)) return ''
  let digits = raw.replace(/\D/g, '')
  if (length === 11 && typeof value === 'number' && value > 0) digits = digits.padStart(11, '0')
  return digits.length === length && !/^(\d)\1+$/.test(digits) ? digits : ''
}

function birthDate(value) {
  if (value instanceof Date && !Number.isNaN(value.valueOf())) return value.toISOString().slice(0, 10)
  const raw = clean(value)
  const brazilian = raw.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/)
  const iso = brazilian
    ? [brazilian[3], brazilian[2].padStart(2, '0'), brazilian[1].padStart(2, '0')].join('-')
    : raw
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return ''
  const date = new Date(iso)
  return Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== iso ? '' : iso
}

const yes = value => ['1', 'sim', 's', 'true', 'verdadeiro', 'x'].includes(normalize(value))

export function readRecords(rows, config, source) {
  const { header, mapping, unit, team } = config
  return rows.slice(header + 1).flatMap(row => {
    const get = key => row[mapping[key]]
    const name = clean(get('name'))
    const cpf = identifier(get('cpf'), 11)
    const cns = identifier(get('cns'), 15)
    if (!name && !cpf && !cns) return []
    if (!cpf && !cns && /^(total( geral)?|subtotal|fim do relatorio)$/.test(normalize(name))) return []
    const age = /^\d{1,3}(\s+anos?)?$/.test(normalize(get('age'))) ? parseInt(get('age'), 10) : null
    return [{
      name, cpf, cns, source, birth: birthDate(get('birth')),
      unit: clean(get('unit')) || unit, team: clean(get('team')) || team, age,
      activePregnancy: yes(get('pregnant')),
      homeCare: ['homeCare', 'domiciled', 'bedridden'].some(key => yes(get(key))),
    }]
  })
}

const unique = items => [...new Set(items.filter(Boolean))]
function ageAt(birth, today) {
  if (!birth || birth > today) return null
  return Number(today.slice(0, 4)) - Number(birth.slice(0, 4)) - Number(today.slice(5) < birth.slice(5))
}

export function consolidate(files, today) {
  const records = files.flatMap(file => file.records)
  const parent = records.map((_, index) => index)
  const first = new Map()
  function root(index) {
    while (parent[index] !== index) {
      parent[index] = parent[parent[index]]
      index = parent[index]
    }
    return index
  }
  records.forEach(({ cpf, cns }, index) => {
    for (const key of [cpf && 'cpf:' + cpf, cns && 'cns:' + cns].filter(Boolean)) {
      if (first.has(key)) parent[root(index)] = root(first.get(key))
      else first.set(key, index)
    }
  })
  const groups = new Map()
  records.forEach((record, index) => {
    const key = root(index)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(record)
  })
  const result = []
  for (const group of groups.values()) {
    const cpf = unique(group.map(record => record.cpf))
    const cns = unique(group.map(record => record.cns))
    const births = unique(group.map(record => record.birth))
    const conflict = cpf.length > 1 || cns.length > 1 || births.length > 1
    for (const entries of conflict ? group.map(record => [record]) : [group]) {
      const ordered = [...entries].sort((a, b) => Number(b.source === 'gdi') - Number(a.source === 'gdi'))
      const pick = key => ordered.find(record => record[key])?.[key] ?? ''
      const row = Object.fromEntries(['name', 'cpf', 'cns', 'birth'].map(key => [key, pick(key)]))
      const locations = [...new Map(ordered.filter(record => record.unit || record.team)
        .map(({ unit, team }) => [JSON.stringify([unit, team]), { unit, team }])).values()]
      const memberships = new Set(entries.map(record => record.source))
      row.unit = unique(locations.map(location => location.unit)).join(' / ')
      row.team = unique(locations.map(location => location.team)).join(' / ')
      row.locations = locations
      row.review = conflict ? 'Dados conflitantes' : (!row.cpf && !row.cns ? 'Sem CPF/CNS válido' : '')
      for (const key of Object.keys(sources)) row[key] = memberships.has(key)
      const ages = entries.filter(entry => entry.source === 'women').map(entry => entry.age).filter(age => age !== null)
      const age = ageAt(row.birth, today) ?? ages[0]
      row.women = row.women && age >= 25 && age <= 64
      row.womenUnknownAge = memberships.has('women') && age === undefined
      row.activePregnancy = entries.some(record => record.source === 'pregnancy' && record.activePregnancy)
      row.homeCare = entries.some(record => record.homeCare)
      result.push(row)
    }
  }
  return result
}

export function countMetrics(rows, files) {
  const available = new Set(files.map(file => file.source))
  const counts = Object.fromEntries(Object.keys(metrics).map(key => [
    key, (key === 'homeCare' ? files.some(file => file.hasHomeCare) : available.has(key)) ? 0 : null,
  ]))
  rows.forEach(row => {
    if (row.review) return
    for (const key of Object.keys(metrics)) if (row[key] && counts[key] !== null) counts[key]++
  })
  return counts
}

export const localDate = date => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(date)
export const dateLabel = date => date ? date.split('-').reverse().join('/') : ''
export const display = (row, key) => typeof row[key] === 'boolean' ? (row[key] ? 'Sim' : '') :
  (key === 'birth' ? dateLabel(row[key]) : row[key]) || ''
