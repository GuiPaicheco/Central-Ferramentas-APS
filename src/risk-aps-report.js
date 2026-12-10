import { seniorLabel } from './risk-data'
import { summaryColumns } from './risk-report'

const collator = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' })

function completedMonths(birth, today) {
  if (!birth || birth > today) return null
  return (Number(today.slice(0, 4)) - Number(birth.slice(0, 4))) * 12 +
    Number(today.slice(5, 7)) - Number(birth.slice(5, 7)) - Number(today.slice(8) < birth.slice(8))
}

function countUser(group, row, sources, pregnancy, weeks, day) {
  const has = sources.has('hypertension')
  const dm = sources.has('diabetes')
  const senior = row.age >= 60
  const child = sources.has('children')
  const groups = Number(has) + Number(dm) + Number(senior) + Number(child) + Number(pregnancy)
  const months = completedMonths(row.birth, day)
  group.total++
  group.has[0] += Number(!has)
  group.has[1] += Number(has && groups === 1)
  group.has[2] += Number(has && dm)
  group.dm[0] += Number(!dm)
  group.dm[1] += Number(dm && groups === 1)
  group.idosos[0] += Number(row.age != null && !senior)
  group.idosos[5] += Number(row.age == null)
  group.idosos[1] += Number(senior && groups === 1)
  group.idosos[2] += Number(senior && has)
  group.idosos[3] += Number(senior && dm)
  group.idosos[4] += Number(senior && has && dm)
  group.children[0] += Number(!child)
  group.children[1] += Number(child)
  group.children[2] += Number(child && months !== null && months < 13)
  group.children[3] += Number(child && months !== null && months >= 13 && months <= 24)
  group.pregnancy[0] += Number(!pregnancy)
  group.pregnancy[1] += Number(pregnancy)
  group.pregnancy[2] += Number(pregnancy && weeks !== null && weeks < 28)
  group.pregnancy[3] += Number(pregnancy && weeks >= 28 && weeks < 36)
  group.pregnancy[4] += Number(pregnancy && weeks >= 36 && weeks <= 41)
  if (row.sex === 'M' || (row.sex === 'F' && months !== null)) {
    const inRange = lower => row.sex === 'F' && months >= lower * 12 && months < 65 * 12
    group.women[0] += Number(!inRange(9))
    group.women[1] += Number(!inRange(25))
    group.women[2] += Number(inRange(9))
    group.women[3] += Number(inRange(25))
    group.knownWomen++
  }

  sources.delete('seniors')
  sources.delete('pregnancy')
  sources.delete('women')
  if (senior) sources.add('seniors')
  if (pregnancy) sources.add('pregnancy')
  if (row.sex === 'F' && months >= 300 && months < 780) sources.add('women')
  for (const { key, keys } of summaryColumns) {
    if (group.summary[key] != null && (keys ?? [key]).every(source => sources.has(source))) group.summary[key]++
  }
}

export function groupApsRows(rows, files, mode, acceptsLocation, day) {
  const available = new Set(files.map(file => file.source))
  const availableIndicators = new Set([...available, 'seniors', 'women'])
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
        total: 0, available, has: [0, 0, 0], dm: [0, 0], idosos: [0, 0, 0, 0, 0, 0],
        summary: Object.fromEntries(summaryColumns.slice(2).map(({ key, keys }) =>
          [key, (keys ?? [key]).every(source => availableIndicators.has(source)) ? 0 : null])),
        children: [0, 0, 0, 0], pregnancy: [0, 0, 0, 0, 0], women: [0, 0, 0, 0], knownWomen: 0,
      })
      const active = records.filter(record => record.source === 'pregnancy' && record.activePregnancy)
      const weeks = new Set(active.map(record => record.gestationalWeeks).filter(Number.isFinite))
      countUser(groups.get(key), row, sources, active.length > 0, weeks.size === 1 ? [...weeks][0] : null, day)
    }
  }
  return [...groups.values()].sort((a, b) => collator.compare(a.unit, b.unit) || collator.compare(a.team, b.team))
}

const when = (group, value, ...sources) => sources.every(source => group.available.has(source)) ? value : null

export const apsTables = [
  {
    name: 'HAS',
    headers: ['Total sem HAS', 'Total somente HAS', 'Total HAS + DM'],
    values: g => [when(g, g.has[0], 'hypertension'), when(g, g.has[1], 'hypertension'),
      when(g, g.has[2], 'hypertension', 'diabetes')],
  },
  {
    name: 'DM',
    headers: ['Total sem diabetes', 'Total somente diabéticos', 'Total DM + HAS'],
    values: g => [when(g, g.dm[0], 'diabetes'), when(g, g.dm[1], 'diabetes'),
      when(g, g.has[2], 'hypertension', 'diabetes')],
  },
  {
    name: seniorLabel,
    headers: [`Total sem ${seniorLabel}`, `Total somente ${seniorLabel}`, `Total ${seniorLabel} + HAS`,
      `Total ${seniorLabel} + DM`, `Total ${seniorLabel} + DM + HAS`, 'Sem idade válida'],
    values: g => [g.idosos[0], g.idosos[1], when(g, g.idosos[2], 'hypertension'),
      when(g, g.idosos[3], 'diabetes'), when(g, g.idosos[4], 'hypertension', 'diabetes'), g.idosos[5]],
  },
  {
    name: 'Crianças',
    headers: ['Total que não são crianças', 'Total somente crianças', 'Total somente crianças com idade menor a 13 meses',
      'Total somente crianças com 13 meses <= idade <= 24 meses'],
    values: g => g.children.map(value => when(g, value, 'children')),
  },
  {
    name: 'Gestantes/Puerpério',
    headers: ['Total que não são gestantes', 'Total somente gestantes', 'Gestantes com até 28 semanas incompletas',
      'Gestantes de 28 a 36 semanas incompletas', 'Gestantes de 36 a 41 semanas'],
    values: g => g.pregnancy.map(value => when(g, value, 'pregnancy')),
  },
  {
    name: 'Mulheres',
    headers: ['Total que não são mulheres de 09 a 64 anos', 'Total que não são mulheres de 25 a 64 anos',
      'Total que são mulheres de 09 a 64 anos', 'Total que são mulheres de 25 a 64 anos', 'Sem sexo ou idade válidos'],
    values: g => [...(g.knownWomen ? g.women : [null, null, null, null]), g.total - g.knownWomen],
  },
]
