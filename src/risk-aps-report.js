import { seniorLabel } from './risk-data.js'
import { groupReportRows, summaryColumns } from './risk-report.js'

const collator = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' })
const compareGroups = (a, b) => collator.compare(a.unit, b.unit) || collator.compare(a.team, b.team)
const conditions = ['hypertension', 'diabetes']
const homeLabel = 'Acamado/Domiciliado'
const homeLabels = {
  seniors: seniorLabel, children: 'Crianças', pregnancy: 'Gestantes',
  hypertension: 'HAS', diabetes: 'DM', women: 'Mulher 25 a 64 anos',
}

export const apsSummaryColumns = [
  ...summaryColumns,
  { key: 'homeCare', label: homeLabel },
  ...summaryColumns.slice(3).map(({ key, keys = [key] }) => ({
    key: ['homeCare', ...keys].join('+'),
    label: [homeLabel, ...keys.map(indicator => homeLabels[indicator])].join(' + '),
    keys,
  })),
]

function completedMonths(birth, today) {
  if (!birth || birth > today) return null
  return (Number(today.slice(0, 4)) - Number(birth.slice(0, 4))) * 12 +
    Number(today.slice(5, 7)) - Number(birth.slice(5, 7)) - Number(today.slice(8) < birth.slice(8))
}

function countUser(group, row, sources, pregnancy, weeks, day) {
  const has = sources.has('hypertension')
  const dm = sources.has('diabetes')
  const senior = row.age >= 60
  const months = completedMonths(row.birth, day)

  group.has += Number(has && !dm)
  group.dm += Number(dm && !has)
  group.both += Number(has && dm)
  group.seniors[0] += Number(senior)
  group.seniors[1] += Number(senior && has && !dm)
  group.seniors[2] += Number(senior && dm && !has)
  group.seniors[3] += Number(senior && has && dm)

  if (sources.has('children') && months !== null) {
    group.children[0] += Number(months >= 0 && months <= 24)
    group.children[1] += Number(months > 0 && months < 13)
    group.children[2] += Number(months > 13 && months < 25)
  }
  group.pregnancy[0] += Number(pregnancy)
  if (pregnancy && weeks !== null) {
    group.pregnancy[1] += Number(weeks >= 0 && weeks < 28)
    group.pregnancy[2] += Number(weeks >= 28 && weeks < 36)
    group.pregnancy[3] += Number(weeks >= 36 && weeks <= 41)
  }
  if (row.sex) group.knownSex++
  if (row.sex && months !== null) group.knownSexAndAge++
  if (row.sex === 'F') {
    group.women[0]++
    if (months !== null) {
      group.women[1] += Number(months >= 36 && months < 300)
      group.women[2] += Number(months >= 300 && months < 780)
      group.womenFrom9To60 += Number(months >= 108 && months < 732)
    }
  }
}

export function groupApsRows(rows, files, mode, acceptsLocation, day) {
  const available = new Set(files.map(file => file.source))
  const byUnit = mode.endsWith('-unit')
  const groups = new Map()
  for (const row of rows) {
    if (row.postpartum) continue
    const memberships = new Map()
    for (const record of row.sourceRecords) {
      if (!acceptsLocation(record)) continue
      const key = JSON.stringify([record.unit, byUnit ? '' : record.team])
      if (!memberships.has(key)) memberships.set(key, { records: [], unit: record.unit, team: record.team })
      memberships.get(key).records.push(record)
    }
    for (const [key, { unit, team, records }] of memberships) {
      const sources = new Set(records.map(record => record.source))
      if (!sources.has('gdi')) continue
      if (!groups.has(key)) groups.set(key, {
        unit: unit || 'Sem UBS informada', team: byUnit ? 'Todas as equipes' : team || 'Sem equipe informada',
        available, has: 0, dm: 0, both: 0, seniors: [0, 0, 0, 0], children: [0, 0, 0],
        pregnancy: [0, 0, 0, 0], women: [0, 0, 0], knownSex: 0, knownSexAndAge: 0, womenFrom9To60: 0,
      })
      const active = records.filter(record => record.source === 'pregnancy' && record.activePregnancy)
      const weeks = new Set(active.map(record => record.gestationalWeeks).filter(Number.isFinite))
      countUser(groups.get(key), row, sources, active.length > 0, weeks.size === 1 ? [...weeks][0] : null, day)
    }
  }
  return [...groups.values()].sort(compareGroups)
}

export function groupApsSummary(rows, files, mode, acceptsLocation) {
  const byUnit = mode.endsWith('-unit')
  const keyFor = (unit, team) => JSON.stringify([unit, byUnit ? '' : team])
  const homeAvailable = files.some(file => file.hasHomeCare || file.source === 'homeCareReport') ||
    rows.some(row => row.homeCare)
  const available = new Set(files.map(file => file.source))
  available.add('seniors') // This cross-reference uses the age stored in the individual report.
  if (rows.some(row => row.women)) available.add('women')
  const homeColumns = apsSummaryColumns.slice(summaryColumns.length)
  const blankTotals = () => Object.fromEntries(homeColumns.map(({ key, keys = [] }) => [
    key, homeAvailable && keys.every(source => available.has(source)) ? 0 : null,
  ]))
  const groups = new Map(groupReportRows(rows, files, mode, acceptsLocation, { collectRows: false }).map(({ unit, team, totals }) => [
    keyFor(unit, team), { unit, team, totals: { ...totals, ...blankTotals() } },
  ]))
  for (const row of rows) {
    if (!row.homeCare || !row.sourceRecords.some(acceptsLocation)) continue
    const unit = row.unit || ''
    const team = byUnit ? '' : row.team || ''
    const key = keyFor(unit, team)
    if (!groups.has(key)) groups.set(key, { unit, team, totals: blankTotals() })
    const { totals } = groups.get(key)
    const flags = {
      seniors: row.age >= 60, children: row.children, pregnancy: row.activePregnancy,
      hypertension: row.hypertension, diabetes: row.diabetes, women: row.women,
    }
    for (const { key: column, keys = [] } of homeColumns) {
      if (totals[column] != null && keys.every(source => flags[source])) totals[column]++
    }
  }
  return [...groups.values()].map(({ unit, team, totals }) => ({
    unit: unit || 'Sem UBS informada', team: team || (byUnit ? 'Todas as equipes' : 'Sem equipe informada'), totals,
  }))
}

const when = (group, value, ...sources) => sources.every(source => group.available.has(source)) ? value : null

export const apsTables = [
  {
    name: 'HAS',
    headers: ['Total somente HAS', 'HAS + DM (concomitantes)'],
    values: group => [when(group, group.has, ...conditions), when(group, group.both, ...conditions)],
  },
  {
    name: 'DM',
    headers: ['Total somente diabéticos', 'DM + HAS (concomitantes)'],
    values: group => [when(group, group.dm, ...conditions), when(group, group.both, ...conditions)],
  },
  {
    name: seniorLabel,
    headers: ['TOTAL Idoso ≥ 60 anos', 'Total Idoso e somente HAS', 'Total Idoso e somente DM',
      'Idoso somente HAS + DM (concomitantes)'],
    values: group => [group.seniors[0], ...group.seniors.slice(1).map(value => when(group, value, ...conditions))],
  },
  {
    name: 'Crianças',
    headers: ['Total somente crianças de 0 a 24 meses', 'Total somente crianças de > 0 < 13 meses',
      'Total somente crianças de > 13 < 25 meses'],
    values: group => group.children.map(value => when(group, value, 'children')),
  },
  {
    name: 'Gestantes Puerpério',
    title: 'Gestantes/Puerpério',
    headers: ['Total de mulheres entre 09 e 60 anos', 'Total de Gestantes', 'Gestantes com até 28 semanas incompletas',
      'Gestantes de 28 a 36 semanas incompletas', 'Gestantes de 36 a 41 semanas'],
    values: group => [group.knownSexAndAge ? group.womenFrom9To60 : null,
      ...group.pregnancy.map(value => when(group, value, 'pregnancy'))],
  },
  {
    name: 'Mulheres',
    headers: ['Total de mulheres', 'Total de mulheres de 03 a 24 anos', 'Total de mulheres de 25 a 64 anos'],
    values: group => [group.knownSex ? group.women[0] : null,
      ...group.women.slice(1).map(value => group.knownSexAndAge ? value : null)],
  },
]
