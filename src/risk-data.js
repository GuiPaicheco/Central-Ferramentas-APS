// Dados de risco para identificação de usuários em situação de vulnerabilidade
export const seniorLabel = 'Idoso ≥ 60 anos'

// Nomes curtos para exibição em tabelas e gráficos
export const sources = {
  gdi: 'GDI · Cadastro de usuários',
  children: 'Crianças ≤ 2 anos',
  pregnancy: 'Gestante ≤ 41 semanas',
  diabetes: 'Pessoa com diabetes',
  hypertension: 'Pessoa com hipertensão',
  seniors: seniorLabel,
  women: 'Mulher 25 a 64 anos',
  homeCareReport: 'Lista de domiciliados e acamados',
}

// Metrcas para exibição em tabelas e gráficos
export const metrics = {
  gdi: 'Cadastrados', seniors: seniorLabel, children: 'Crianças',
  pregnancy: 'Gestantes / puérperas', hypertension: 'HAS',
  diabetes: 'Diabéticos', women: 'Mulher 25 a 64 anos',
  homeCare: 'Domiciliados / acamados',
}

// Nomes das colunas do relatório
export const columns = {
  name: 'Usuário', cpf: 'CPF', cns: 'CNS', birth: 'Nascimento', age: 'Idade',
  unit: 'UBS', team: 'Equipe', area: 'Área', microarea: 'Microárea', ...metrics, review: 'Vinculação',
}

// "Apelidos" para normalização de nomes de colunas e campos de dados
const aliases = {
  name: ['nome', 'paciente', 'nome paciente', 'nome do paciente', 'nome cidadao', 'nome do cidadao', 'nome usuario', 'nome do usuario', 'nome completo', 'nome da pessoa', 'cidadao', 'usuario', 'beneficiario', 'nome beneficiario', 'nome da cidada', 'nome da usuaria', 'nome da mulher', 'nome completo da paciente', 'nome da beneficiaria', 'nome da pessoa atendida', 'nome da paciente atendida', 'nome civil', 'nome completo da cidada', 'cidada', 'usuaria', 'beneficiaria'],
  cpf: ['cpf', 'entf cpf', 'cpf paciente', 'cpf do paciente', 'cpf cidadao', 'numero cpf', 'nu cpf', 'nr cpf', 'cpf cns', 'cns cpf', 'cpf ou cns', 'cns ou cpf', 'cpf e cns', 'cns e cpf', 'cpf cns do cidadao', 'cpf cartao sus', 'documento cpf cns'],
  cns: ['cns', 'cns paciente', 'cns do paciente', 'cartao sus', 'cartao nacional de saude', 'numero cns', 'nu cns', 'nr cns', 'cartao do sus', 'no cartao sus', 'numero do cartao nacional de saude', 'cpf cns', 'cns cpf', 'cpf ou cns', 'cns ou cpf', 'cpf e cns', 'cns e cpf', 'cpf cns do cidadao', 'cpf cartao sus', 'documento cpf cns'],
  sex: ['sexo', 'sexo biologico', 'sexo do cidadao', 'sexo do usuario', 'ds sexo', 'no sexo'],
  birth: ['nascimento', 'data nascimento', 'data de nascimento', 'dt nascimento', 'dt nasc', 'data nasc', 'data de nasc', 'nasc', 'nascimento paciente'],
  unit: ['ubs', 'unidade', 'unidade de saude', 'estabelecimento', 'estabelecimento de saude', 'nome estabelecimento', 'nome da unidade', 'nome do estabelecimento', 'unidade de atendimento', 'unidade de referencia', 'unidade basica de saude', 'unidade vinculada', 'nome cnes'],
  cnes: ['cnes', 'codigo cnes', 'numero cnes', 'cod cnes', 'cnes da unidade', 'cnes unidade', 'cnes do estabelecimento'],
  team: ['equipe', 'ine', 'nome equipe', 'nome da equipe', 'equipe de saude', 'equipe vinculada', 'equipe de referencia', 'nome equipe esf', 'codigo ine'],
  area: ['area', 'area cod', 'codigo area', 'codigo da area', 'numero da area'],
  microarea: ['microarea', 'miar cod', 'microarea cod', 'micro area', 'codigo microarea', 'codigo da microarea', 'numero da microarea'],
  homeCare: ['domiciliado acamado', 'domiciliado ou acamado', 'domiciliado acamado indicador'],
  domiciled: ['domiciliado', 'domiciliada', 'paciente domiciliado', 'esta domiciliado', 'condicao domiciliado'],
  bedridden: ['acamado', 'acamada', 'paciente acamado', 'esta acamado', 'condicao acamado'],
  pregnant: ['gestante', 'gestacao', 'esta gestante', 'gravida'],
  postpartum: ['e puerpera', 'puerpera', 'esta puerpera', 'puerperio', 'em puerperio', 'esta em puerperio'],
  pregnancyStart: ['dum', 'data da ultima menstruacao'],
  gestationalAge: ['idade gestacional', 'idade gestacional semanas e dias', 'semanas de gestacao', 'idade gestacional em semanas', 'ig semanas'],
  pregnancyOutcome: ['data de desfecho', 'data do desfecho', 'desfecho gestacional'],
}

// Higienização de valores de campos de dados
const clean = value => String(value ?? '').trim()
export const normalize = value => clean(value).normalize('NFD').replace(/\p{Diacritic}/gu, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

// Mapa de nomes de UBSs por CNES e por nome normalizado das 41 unidades
const unitsByCnes = new Map([
  ['2126028', 'UBS ALCIDES BRAZ'],
  ['2126060', 'UBS ALTEROSAS'],
  ['2126427', 'UBS ALVORADA'],
  ['6305245', 'UBS AMAZONAS'],
  ['2125919', 'UBS ANGOLA'],
  ['3419371', 'UBS BANDEIRINHAS'],
  ['2125935', 'UBS BUENO FRANCO'],
  ['2125994', 'UBS CACHOEIRA'],
  ['5320348', 'UBS CAIC CAPELINHA'],
  ['6213618', 'UBS CAMPOS ELISEOS'],
  ['0856762', 'UBS CELSO ALVES PEDROSA'],
  ['2125951', 'UBS CIDADE VERDE'],
  ['2125978', 'UBS CITROLANDIA'],
  ['5128218', 'UBS COLONIA'],
  ['3419363', 'UBS CRUZEIRO DO SUL'],
  ['2126087', 'UBS DOM BOSCO'],
  ['7924097', 'UBS DUQUE DE CAXIAS'],
  ['5139074', 'UBS GUANABARA'],
  ['2125927', 'UBS HOMERO GIL'],
  ['2126192', 'UBS ICAIVERA'],
  ['2126141', 'UBS IMBIRUCU'],
  ['2126176', 'UBS LARANJEIRAS'],
  ['2125900', 'UBS MARIMBA'],
  ['4659031', 'UBS NITEROI'],
  ['6935699', 'UBS NOSSA SENHORA DE FATIMA'],
  ['5896002', 'UBS NOVA BADEN'],
  ['3910865', 'UBS PARQUE DO CEDRO'],
  ['6409296', 'UBS PAULO CAMILO'],
  ['2125986', 'UBS PETROPOLIS'],
  ['2126095', 'UBS PETROVALE'],
  ['2126109', 'UBS PTB'],
  ['4702301', 'UBS SAO JOAO'],
  ['4796020', 'UBS SAO LUIZ'],
  ['2894912', 'UBS SITIO POCOES'],
  ['9860673', 'UBS TERESOPOLIS'],
  ['5307767', 'UBS TRINCHEIRA'],
  ['5505844', 'UBS UNIVERSAL'],
  ['2126435', 'UBS VIANOPOLIS'],
  ['2126117', 'UBS VILA BEMGE'],
  ['2126168', 'UBS VILA CRISTINA'],
  ['9814809', 'UBS VILA RECREIO'],
])

// Mapa de nomes de UBSs por nome normalizado das 41 unidades
const unitNameKey = value => normalize(value).replace(/^(ubs|unidade basica de saude) /, '')
const unitsByName = new Map([...unitsByCnes.values()].map(name => [unitNameKey(name), name]))

// Lista de nomes de UBSs normalizados, ordenados por comprimento decrescente para correspondência de prefixos
const unitNamesByLength = [...unitsByName.keys()].sort((a, b) => b.length - a.length)

// Limpeza de valores de campos de dados que podem conter CNES ou nomes de UBSs
function unitFromCnes(value) {
  const input = clean(value)
  const code = input.match(/^(?:CNES\s*[:\-]?\s*)?(\d{1,7})(?:[.,]0+)?$/i)?.[1]
  return code ? unitsByCnes.get(code.padStart(7, '0')) : undefined
}

// Determinação da UBS canônica a partir de CNES ou nome da unidade
function canonicalUnit(unit, cnes) {
  const name = unitNameKey(unit)
  const longName = unitNamesByLength.find(key => name.startsWith(key + ' '))
  return unitFromCnes(cnes) ?? unitFromCnes(unit) ?? unitsByName.get(name) ??
    unitsByName.get(longName) ?? (clean(unit) || clean(cnes))
}

// Colunas que vão identificar o usuário
const identityColumns = ['name', 'cpf', 'cns']
const identityHeading = /nome|paciente|cidad[aã]|usu[aá]ri|benefici[aá]ri|mulher|cpf|cns|cart[aã]o/i

// Normalização de nomes de colunas para identificação de usuários
function normalizeHeader(value) {
  return normalize(value)
    .replace(/^(n|nr|nro|numero|num|no) (do |da )?(?=cpf\b|cns\b|cartao\b)/, '')
    .replace(/ (do |da |de )?(paciente|cidada[oa]|usuari[oa]|beneficiari[oa]|mulher)$/, '')
}

// Apelidos dos cabeçalhos
const headerAliases = Object.fromEntries(Object.entries(aliases).map(([key, names]) => [
  key, [...new Set(names.flatMap(name => [name, normalizeHeader(name)]))],
]))

// Procura informações principais do cabeçalho
export function findHeader(rows) {
  let best = null
  for (let index = 0; index < rows.length; index++) {
    // Prefer the report opening. Continue through any preamble if it has no header.
    if (index >= 60 && best) break
    const row = rows[index]
    if (!row?.some(value => typeof value === 'string' && identityHeading.test(value))) continue
    const raw = row.map(normalize)
    const normalized = raw.map(normalizeHeader)
    const mapping = Object.fromEntries(Object.entries(headerAliases).map(([key, names]) => [
      key, names.map(name => raw.indexOf(name)).find(column => column >= 0) ??
      names.map(name => normalized.indexOf(name)).find(column => column >= 0) ?? -1,
    ]))
    if (identityColumns.every(key => mapping[key] < 0)) continue
    const identity = (mapping.name >= 0 ? 2 : 0) + (mapping.cpf >= 0 || mapping.cns >= 0 ? 3 : 0)
    const score = identity * 20 + new Set(Object.values(mapping).filter(value => value >= 0)).size
    if (!best || score > best.score) best = { header: index, mapping, score }
  }
  return best
}

// Identifica CPF válido
function identifier(value, length) {
  const raw = clean(value)
  if (!/^[\d\s.\-/]+$/.test(raw)) return ''
  let digits = raw.replace(/\D/g, '')
  if (length === 11 && typeof value === 'number' && value > 0) digits = digits.padStart(11, '0')
  return digits.length === length && !/^(\d)\1+$/.test(digits) ? digits : ''
}

// Calcula a idade a partir da data de nascimento e da data atual
function birthDate(value, date1904) {
  if (value instanceof Date && !Number.isNaN(value.valueOf())) return value.toISOString().slice(0, 10)
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value < 100000) {
    const offset = date1904 ? 24107 : value < 60 ? 25568 : 25569
    return new Date((Math.floor(value) - offset) * 86400000).toISOString().slice(0, 10)
  }
  const raw = clean(value).replace(/[T ]\d{2}:\d{2}.*$/, '')
  const brazilian = raw.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/) // Só brasileiro!!
  const iso = brazilian
    ? [brazilian[3], brazilian[2].padStart(2, '0'), brazilian[1].padStart(2, '0')].join('-')
    : raw
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return ''
  const date = new Date(iso)
  return Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== iso ? '' : iso
}

// Normaliza valores de campos booleanos (verdadeiros) pra essa bomba funcionar
const yes = value => ['1', 'sim', 's', 'true', 'verdadeiro', 'x'].includes(normalize(value))

// Calcula a idade gestacional a partir de semanas e dias
function gestationalWeeks(value) {
  const raw = clean(value)
  const match = raw.match(/^(\d{1,2})(?:[.,]\d+|\s*(?:s(?:em(?:ana)?s?)?\.?)(?:\s*(?:e\s*)?\d{1,2}\s*(?:d(?:ias?)?)?\.?)?|\s*\+\s*\d{1,2})?$/i)
  return match ? Number(match[1]) : null
}

// Determina se ainda está gestante ou puérpera
function activePregnancy(get, date1904) {
  if (yes(get('postpartum')) || birthDate(get('pregnancyOutcome'), date1904)) return false
  const status = normalize(get('pregnant'))
  if (status) return yes(status)
  return Boolean(birthDate(get('pregnancyStart'), date1904) || gestationalWeeks(get('gestationalAge')) !== null)
}

// Determina a ESF do paciente a partir do número da equipe e da unidade, se possível. Caso contrário, retorna a equipe informada
function teamNumber(value) {
  const match = clean(value).match(/^(?:ESF\s*0*(\d{1,3})(?=\s|$)|0*(\d{1,3})$)/i)
  const number = Number(match?.[1] ?? match?.[2])
  return number > 0 ? String(number).padStart(3, '0') : ''
}

// Higieniza o nome da equipe, removendo o número da equipe do final do nome (quando houver)
function cleanTeam(value) {
  const team = clean(value).replace(/\s+/g, ' ')
  const named = team.match(/^ESF\s*(\d+)\s+(.+)$/i)
  if (!named || !teamNumber(team)) return team
  const name = named[2].replace(/\s+(?:[-–—(]\s*)?\d{5,}\)?$/, '').trim()
  return `ESF ${teamNumber(team)} ${name.toLocaleUpperCase('pt-BR')}`
}

// Determina a chave de agrupamento de equipe a partir da unidade e do número da equipe
const teamKey = (unit, number) => JSON.stringify([unit, number])

// Determina as localizações dos registros com base nas equipes nomeadas e nas unidades associadas aos números das equipes
function recordLocations(records, namedTeams, unitsByTeamNumber) {
  return records.map(record => {
    const number = teamNumber(record.team)
    const matchingUnits = unique(records
      .filter(other => number && teamNumber(other.team) === number)
      .map(other => other.unit))
    const shortTeam = number && /^(?:ESF\s*)?\d+$/i.test(record.team)
    const inferredUnit = record.source === 'gdi' && shortTeam && teamNumber(record.area) === number &&
      !matchingUnits.length && unitsByTeamNumber.get(number)
    const fallbackUnit = inferredUnit && records.every(other => !other.unit || other.unit === inferredUnit)
      ? inferredUnit : ''
    const unit = record.unit || (matchingUnits.length === 1 ? matchingUnits[0] : fallbackUnit)
    const knownTeam = unit && number && namedTeams.get(teamKey(unit, number))
    const team = knownTeam || (shortTeam ? `ESF ${number}` : record.team)
    return { unit, team }
  })
}

// Faz a leitura dos registros de pacientes a partir das linhas da planilha, usando o cabeçalho e o mapeamento fornecidos até então
export function readRecords(rows, config, source) {
  const { header, mapping, date1904 } = config
  return collectRecords(header + 1, rows.length, (row, column) => rows[row]?.[column], mapping, date1904, source)
}

// Faço a coleta dos registros de pacientes a partir das linhas da planilha, usando o cabeçalho e o mapeamento
export function collectRecords(start, end, cell, mapping, date1904, source) {
  const records = []
  for (let row = start; row < end; row++) {
    const get = key => mapping[key] >= 0 ? cell(row, mapping[key]) : undefined
    const name = clean(get('name'))
    const cpf = identifier(get('cpf'), 11)
    const cns = identifier(get('cns'), 15)
    if (!name && !cpf && !cns) continue
    if (!cpf && !cns && /^(total( geral)?|subtotal|fim do relatorio)$/.test(normalize(name))) continue
    const area = clean(get('area'))
    const microarea = clean(get('microarea'))
    const sex = normalize(get('sex'))
    records.push({
      sex: ['f', 'feminino', 'feminina', 'mulher'].includes(sex) ? 'F' : ['m', 'masculino', 'homem'].includes(sex) ? 'M' : '',
      name, cpf, cns, source, birth: birthDate(get('birth'), date1904),
      unit: canonicalUnit(get('unit'), get('cnes')),
      team: cleanTeam(get('team')) || (source === 'gdi' ? area : ''), area, microarea,
      postpartum: source === 'pregnancy' && yes(get('postpartum')),
      gestationalWeeks: source === 'pregnancy' ? gestationalWeeks(get('gestationalAge')) : null,
      activePregnancy: source === 'pregnancy' && activePregnancy(get, date1904),
      homeCare: ['homeCare', 'domiciled', 'bedridden'].some(key => yes(get(key))),
    })
  }
  return records
}

// Leitura do relatório cabuloso de domiciliados e acamados
export function readHomeCareReport(range, cell, date1904) {
  const records = []
  let columns
  for (let row = range.s.r; row <= range.e.r; row++) {
    const entry = columns && clean(cell(row, columns.name)).match(/^\d+\s*-\s*\d+\s+[-–—]\s*(\S.*)$/)
    if (entry) {
      records.push({
        name: entry[1].trim(),
        cpf: '',
        cns: identifier(cell(row, columns.cns), 15),
        birth: birthDate(cell(row, columns.birth), date1904),
        unit: '', team: '', area: '', microarea: '',
        source: 'homeCareReport', homeCare: true, activePregnancy: false,
      })
      continue
    }
    const headings = new Map()
    for (let column = range.s.c; column <= range.e.c; column++) {
      const heading = normalize(cell(row, column))
      if (heading) headings.set(heading, column)
    }
    if (!headings.has('usuario do servico') || !headings.has('cartao sus') ||
      !headings.has('data nasc')) continue
    columns = { name: headings.get('usuario do servico'), cns: headings.get('cartao sus'), birth: headings.get('data nasc') }
  }
  return columns ? records : null
}

// Retorna uma lista com elementos únicos
const unique = items => [...new Set(items.filter(Boolean))]
function ageAt(birth, today) {
  if (!birth || birth > today) return null
  return Number(today.slice(0, 4)) - Number(birth.slice(0, 4)) - Number(today.slice(5) < birth.slice(5))
}

// Consolida os registros de pacientes
export function consolidate(files, today) {
  const records = files.flatMap(file => file.records)
  const namedTeams = new Map()
  const unitsByTeamNumber = new Map()
  for (const { unit, team, source } of records) {
    const number = teamNumber(team)
    if (!unit || !number || !/^ESF \d{3} .+$/.test(team)) continue
    if (source !== 'gdi') {
      if (!unitsByTeamNumber.has(number)) unitsByTeamNumber.set(number, unit)
      else if (unitsByTeamNumber.get(number) !== unit) unitsByTeamNumber.set(number, '')
    }
    const key = teamKey(unit, number)
    if (!namedTeams.has(key)) namedTeams.set(key, team)
    else if (normalize(namedTeams.get(key)) !== normalize(team)) namedTeams.set(key, '')
  }
  const parent = Int32Array.from(records, (_, index) => index)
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
  first.clear()
  const groups = new Map()
  records.forEach((record, index) => {
    const key = root(index)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(record)
  })
  const result = []
  for (const [groupKey, group] of groups) {
    groups.delete(groupKey)
    const cpf = unique(group.map(record => record.cpf))
    const cns = unique(group.map(record => record.cns))
    const births = unique(group.map(record => record.birth))
    const conflict = cpf.length > 1 || cns.length > 1
    for (const entries of conflict ? group.map(record => [record]) : [group]) {
      const ordered = [...entries].sort((a, b) => Number(b.source === 'gdi') - Number(a.source === 'gdi'))
      const pick = key => ordered.find(record => record[key])?.[key] ?? ''
      const row = Object.fromEntries(['name', 'cpf', 'cns', 'birth', 'area', 'microarea'].map(key => [key, pick(key)]))
      row.sex = pick('sex') || (entries.some(record => record.source === 'women') ? 'F' : '')
      row.postpartum = entries.some(record => record.postpartum)
      const sourceLocations = recordLocations(ordered, namedTeams, unitsByTeamNumber)
      const locations = [...new Map(sourceLocations.filter(({ unit, team }) => unit || team)
        .map(location => [JSON.stringify(location), location])).values()]
      row.sourceRecords = ordered.map((record, index) => {
        const { unit, team } = sourceLocations[index]
        const candidates = locations.filter(location =>
          (!unit || unit === location.unit) && (!team || team === location.team))
        const units = unique(candidates.map(location => location.unit))
        const teams = unique(candidates.map(location => location.team))
        return {
          source: record.source, activePregnancy: record.activePregnancy, gestationalWeeks: record.gestationalWeeks,
          unit: unit || (units.length === 1 ? units[0] : ''),
          team: team || (teams.length === 1 ? teams[0] : ''),
        }
      })
      const memberships = new Set(entries.map(record => record.source))
      row.unit = unique(locations.map(location => location.unit)).join(' / ')
      row.team = unique(locations.map(location => location.team)).join(' / ')
      row.locations = locations
      row.identityReview = conflict ? 'CPF/CNS conflitantes' : (!row.cpf && !row.cns ? 'Sem CPF/CNS válido' : '')
      const birthConflict = !conflict && births.length > 1
      if (birthConflict) row.birth = ''
      row.review = row.identityReview || (birthConflict ? 'Nascimento divergente' : '')
      for (const key of Object.keys(sources)) row[key] = memberships.has(key)
      row.age = ageAt(row.birth, today)
      row.activePregnancy = entries.some(record => record.source === 'pregnancy' && record.activePregnancy)
      row.homeCare = entries.some(record => record.homeCare)
      result.push(row)
    }
  }
  return result
}

// Faz a contagem das métricas de risco por linha de usuário, considerando as unidades e equipes selecionadas, e filtrando por localizações aceitas
export function countMetrics(rows, files, { unit = '', team = '', acceptsLocation = territoryFilter(unit ? [unit] : [], team ? [team] : []) } = {}) {
  const available = new Set(files.map(file => file.source))
  const counts = Object.fromEntries(Object.keys(metrics).map(key => [
    key, (key === 'homeCare' ? files.some(file => file.hasHomeCare) : available.has(key)) ? 0 : null,
  ]))
  counts.activePregnancy = 0
  for (const row of rows) {
    for (const record of row.sourceRecords) {
      if (!acceptsLocation(record)) continue
      if (counts[record.source] !== null) counts[record.source]++
      if (record.source === 'pregnancy' && record.activePregnancy) counts.activePregnancy++
    }
    if (row.homeCare && counts.homeCare !== null) counts.homeCare++
  }
  return counts
}

// Formata datas para exibição no padrão sueco (YYYY-MM-DD) com fuso horário de São Paulo
export const localDate = date => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(date)
export const dateLabel = date => date ? date.split('-').reverse().join('/') : ''
export const display = (row, key) => typeof row[key] === 'boolean' ? (row[key] ? 'Sim' : '') :
  (key === 'birth' ? dateLabel(row[key]) : key === 'age' ? String(row.age ?? '') : row[key]) || ''

// Filtro para pacientes sem UBS informada
export const NO_UNIT_FILTER = '__sem_ubs_informada__'

// Determina a chave de agrupamento de equipe a partir da unidade e do nome da equipe
export const territoryTeamKey = ({ unit, team }) => JSON.stringify([unit || '', team])

// Filtro territorial
export function territoryFilter(units, teams) {
  const selectedUnits = new Set(units)
  const selectedTeams = new Set(teams)
  return location =>
    (!selectedUnits.size || selectedUnits.has(location.unit || NO_UNIT_FILTER)) &&
    (!selectedTeams.size || selectedTeams.has(location.team) || selectedTeams.has(territoryTeamKey(location)))
}

// Filtrar pacientes
export function filterPatients(rows, { unit, team, units = unit ? [unit] : [], teams = team ? [team] : [], conditions, available }) {
  const active = conditions.filter(key => available.includes(key))
  const acceptsLocation = territoryFilter(units, teams)
  const includesUnassigned = units.includes(NO_UNIT_FILTER)
  return rows.filter(row =>
    ((!units.length && !teams.length) ||
      row.locations.some(location => (location.unit || !units.length || !row.unit) && acceptsLocation(location)) ||
      (includesUnassigned && !teams.length && !row.unit)) &&
    active.every(key => row[key] === true))
}
