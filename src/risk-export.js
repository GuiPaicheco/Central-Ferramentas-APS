import { apsTables, groupApsRows } from './risk-aps-report'
import { columns, display } from './risk-data'
import { groupReportRows, summaryColumns, summaryColumnLabels } from './risk-report'

function sheetName(workbook, label) {
  const base = label.replace(/[\\/\[\]:*?]/g, ' ').trim().replace(/^'+|'+$/g, '') || 'Dados'
  let name = base.slice(0, 31).replace(/'+$/, '')
  let suffix = 2
  const used = new Set(workbook.worksheets.map(sheet => sheet.name.toLowerCase()))
  while (used.has(name.toLowerCase())) {
    const end = ` (${suffix++})`
    name = base.slice(0, 31 - end.length) + end
  }
  return name
}

function fill(cell, rgb) {
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + rgb } }
}

function writeSheet(workbook, name, { heading, headers, records, values, highlight }) {
  if (records.length + heading.length + 1 > 1048576) throw new Error('Limite de linhas do Excel excedido.')
  const headerRow = heading.length + 1
  const sheet = workbook.addWorksheet(sheetName(workbook, name), { views: [{ state: 'frozen', ySplit: headerRow }] })
  heading.forEach((value, i) => {
    const row = i + 1
    if (headers.length > 1) sheet.mergeCells(row, 1, row, headers.length)
    const cell = sheet.getCell(row, 1)
    cell.value = value
    cell.font = { bold: i === 0, size: i === 0 ? 16 : 11, color: { argb: 'FFFFFFFF' } }
    cell.alignment = { vertical: 'middle', wrapText: true }
    fill(cell, '072A7E')
    sheet.getRow(row).height = i === 0 ? 28 : 30
  })
  sheet.addRow(headers).eachCell(cell => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    cell.alignment = { vertical: 'middle', wrapText: true }
    fill(cell, '123C93')
  })
  sheet.getRow(headerRow).height = 34
  const widths = headers.map(label => Math.min(42, Math.max(16, label.length + 4)))
  records.forEach((record, index) => {
    sheet.addRow(values(record)).eachCell({ includeEmpty: true }, (cell, col) => {
      widths[col - 1] = Math.min(60, Math.max(widths[col - 1], String(cell.value ?? '').length + 3))
      if (highlight?.(record, col - 1)) {
        fill(cell, 'E4F4E8')
        cell.font = { bold: true, color: { argb: 'FF11652C' } }
      } else if (index % 2) fill(cell, 'F1F5FA')
      cell.alignment = { vertical: 'middle', wrapText: true }
    })
  })
  widths.forEach((width, index) => { sheet.getColumn(index + 1).width = width })
  sheet.autoFilter = { from: { row: headerRow, column: 1 }, to: { row: records.length + headerRow, column: headers.length } }
  return sheet
}

function addChart(workbook, chart) {
  const sheet = workbook.addWorksheet(sheetName(workbook, 'Gráfico'))
  sheet.getCell('A1').value = 'Indicadores · ' + (chart.title || 'Gráfico do painel')
  sheet.getCell('A1').font = { bold: true, size: 15, color: { argb: 'FF072A7E' } }
  sheet.getCell('A2').value = chart.scope
  const image = workbook.addImage({ base64: chart.png, extension: 'png' })
  sheet.addImage(image, { tl: { col: 0, row: 3 }, ext: { width: chart.width, height: chart.height } })
  const tableRow = 5 + Math.ceil(chart.height / 20)
  sheet.getRow(tableRow).values = ['Indicador do recorte atual', 'Quantidade', 'Base do recorte', 'Percentual']
  sheet.getRow(tableRow).eachCell(cell => {
    fill(cell, '123C93')
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  })
  chart.values.forEach(([label, count, total], index) => {
    const row = sheet.getRow(tableRow + index + 1)
    row.values = [label, count, total, total ? count / total : null]
    row.getCell(4).numFmt = '0.0%'
  })
  const widths = [44, 18, 20, 17]
  widths.forEach((value, index) => { sheet.getColumn(index + 1).width = value })
}

export async function exportWorkbook({ rows, files, visible, summaryVisible, scope, mode, reportType, acceptsLocation, chart, includeChart, date, day }) {
  const { default: ExcelJS } = await import('exceljs')
  const workbook = new ExcelJS.Workbook()
  const isAps = reportType === 'aps'
  if (isAps && !files.some(file => file.source === 'gdi')) throw new Error('Importe o Cadastro de Usuários do GDI para gerar a Consolidação APS.')
  const grouped = mode.startsWith('split') || (!isAps && mode !== 'patients')
  const groups = grouped ? groupReportRows(rows, files, mode, acceptsLocation) : []
  if (grouped && !groups.length) throw new Error('Não há registros no recorte escolhido.')
  const headings = (title, location) => [title, 'UBS: ' + location.unit, 'Equipe: ' + location.team, 'Exportação: ' + date]
  const individualValue = (row, key) => {
    if (isAps && key === 'pregnancy') return row.activePregnancy
    if (isAps && key === 'seniors') return row.age >= 60
    if (isAps && key === 'women') return row.sex === 'F' && row.age >= 25 && row.age <= 64
    return row[key]
  }
  const patients = (name, records, location, keys = visible) => writeSheet(workbook, name, {
    heading: headings(isAps ? 'Consolidação APS' : 'Perfil de risco por UBS', location),
    headers: keys.map(key => isAps && key === 'pregnancy' ? 'Gestantes' : columns[key]),
    records, values: record => keys.map(key => typeof record[key] === 'boolean' ? (individualValue(record, key) ? 'Sim' : '') : display(record, key)),
    highlight: (record, index) => individualValue(record, keys[index]) === true,
  })
  if (isAps) {
    patients('Geral Individual', rows, scope, Object.keys(columns))
    const aggregates = groupApsRows(rows, files, mode, acceptsLocation, day)
    const label = ({ key, label, keys }) => {
      if (key === 'gdi') return 'Total Usuários Cadastrados'
      if (key === 'pregnancy') return 'Gestantes'
      return keys?.includes('pregnancy') ? label.replace('Gestantes / puérperas', 'Gestantes') : label
    }
    writeSheet(workbook, 'Geral Consolidado', {
      heading: [...headings('Geral Consolidado', scope), 'Base: usuários cadastrados no GDI, sem puérperas. Idosos classificados pela idade.'],
      headers: summaryColumns.map(label),
      records: aggregates,
      values: group => [group.unit, group.team, ...summaryColumns.slice(2).map(({ key }) => group.summary[key])],
    })
    for (const { name, headers, values } of apsTables) {
      writeSheet(workbook, name, {
        heading: [...headings(name, scope), 'Base: usuários cadastrados no GDI, sem puérperas. Ausência de marcador indica ausência no relatório importado. Faixas exigem dados válidos. Células vazias indicam fonte ausente ou classificação indisponível.'],
        headers: ['UBS', 'Equipe', 'Total Usuários Cadastrados', ...headers],
        records: aggregates,
        values: group => [group.unit, group.team, group.total, ...values(group)],
      })
    }
    if (includeChart) {
      const base = aggregates.reduce((total, group) => total + group.total, 0)
      const indicators = summaryColumns.slice(2, 9).filter(({ key }) => aggregates.some(group => group.summary[key] != null))
      const sheet = writeSheet(workbook, 'Gráfico', {
        heading: [...headings('Indicadores da Consolidação APS', scope), 'Os totais somam os grupos exibidos no Geral Consolidado.'],
        headers: ['Indicador', 'Quantidade', 'Base', 'Percentual'],
        records: indicators,
        values: column => {
          const count = aggregates.reduce((total, group) => total + (group.summary[column.key] ?? 0), 0)
          return [label(column), count, base, base ? count / base : null]
        },
      })
      sheet.getColumn(4).numFmt = '0.0%'
      if (indicators.length) sheet.addConditionalFormatting({
        ref: 'D7:D' + (6 + indicators.length),
        rules: [{ type: 'dataBar', cfvo: [{ type: 'num', value: 0 }, { type: 'num', value: 1 }], color: 'FF4472C4' }],
      })
    }
  } else if (mode === 'patients') patients('Usuários', rows, scope)
  if (mode.startsWith('split')) {
    for (const group of groups) {
      const unit = group.unit || 'Sem UBS informada'
      const team = group.team || (mode.endsWith('team') ? 'Sem equipe informada' : 'Todas as equipes')
      patients(mode.endsWith('team') ? team : unit, group.rows, { unit, team }, isAps ? Object.keys(columns) : visible)
    }
  } else if (!isAps && mode !== 'patients') {
    const name = mode.endsWith('team') ? 'Consolidado por equipe' : 'Consolidado por UBS'
    writeSheet(workbook, name, {
      heading: [...headings(name, scope), 'Indicadores simples contam linhas de origem. Combinações contam pessoas vinculadas com todos os indicadores na mesma UBS ou equipe. Células vazias indicam fonte não importada.'],
      headers: summaryVisible.map(key => summaryColumnLabels[key]), records: groups,
      values: group => summaryVisible.map(key => {
        if (key === 'unit') return group.unit || 'Sem UBS informada'
        if (key === 'team') return group.team || 'Sem equipe informada'
        return group.totals[key]
      }),
    })
  }
  if (chart) addChart(workbook, chart)
  const buffer = await workbook.xlsx.writeBuffer()
  const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
  return { url, name: (isAps ? 'Consolidacao_APS_' : 'Perfil_de_risco_APS_') + day + '.xlsx' }
}
