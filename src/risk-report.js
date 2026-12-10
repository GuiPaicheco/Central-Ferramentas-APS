import { metrics, seniorLabel } from './risk-data.js'

const groupMetrics = ['seniors', 'children', 'pregnancy', 'hypertension', 'diabetes', 'women']
const shortLabels = { seniors: seniorLabel, children: 'Crianças', pregnancy: 'Gestantes / puérperas', hypertension: 'HAS', diabetes: 'Diabéticos', women: 'Mulheres' }

function combinations(keys) {
  return keys.reduce((sets, key) => [...sets, ...sets.map(set => [...set, key])], [[]])
    .filter(set => set.length > 1 &&
      !(set.includes('children') && set.some(key => ['seniors', 'pregnancy', 'women'].includes(key))) &&
      !(set.includes('seniors') && set.includes('pregnancy')))
    .sort((a, b) => a.length - b.length)
}

const combined = combinations(groupMetrics)
export const summaryColumns = [
  { key: 'unit', label: 'UBS' },
  { key: 'team', label: 'Equipe' },
  ...['gdi', ...groupMetrics].map(key => ({ key, label: metrics[key] })),
  ...combined.map(keys => ({ key: keys.join('+'), label: keys.map(key => shortLabels[key]).join(' + '), keys })),
]
export const summaryColumnLabels = Object.fromEntries(summaryColumns.map(({ key, label }) => [key, label]))

const collator = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' })
const byTeam = mode => mode.endsWith('team')

export function groupReportRows(rows, files, mode, acceptsLocation, { collectRows = true } = {}) {
  const teamMode = byTeam(mode)
  const groups = new Map()
  const available = new Set(files.map(file => file.source))
  const groupKey = ({ unit, team }) => JSON.stringify([unit, teamMode ? team : ''])
  for (const row of rows) {
    const locations = row.sourceRecords.filter(acceptsLocation)
    if (!locations.length) continue
    const recordsByGroup = new Map()
    for (const record of locations) {
      const key = groupKey(record)
      if (!recordsByGroup.has(key)) recordsByGroup.set(key, [])
      recordsByGroup.get(key).push(record)
    }
    const memberships = new Set()
    for (const location of locations) {
      const key = groupKey(location)
      if (memberships.has(key)) continue
      memberships.add(key)
      if (!groups.has(key)) {
        const totals = Object.fromEntries(['gdi', ...groupMetrics].map(source => [source, available.has(source) ? 0 : null]))
        for (const keys of combined) totals[keys.join('+')] = keys.every(source => available.has(source)) ? 0 : null
        groups.set(key, { unit: location.unit, team: teamMode ? location.team : '', rows: [], totals })
      }
      const group = groups.get(key)
      if (collectRows) group.rows.push(row)
      const records = recordsByGroup.get(key) ?? []
      const sources = new Set(records.map(record => record.source))
      for (const record of records) if (Object.hasOwn(group.totals, record.source)) group.totals[record.source]++
      if (row.identityReview) continue
      for (const keys of combined) {
        if (keys.every(source => sources.has(source))) group.totals[keys.join('+')]++
      }
    }
  }
  return [...groups.values()].sort((a, b) =>
    collator.compare(a.unit || '\uffff', b.unit || '\uffff') ||
    collator.compare(a.team || '\uffff', b.team || '\uffff'))
}
