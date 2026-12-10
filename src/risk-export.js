import { apsSummaryColumns, apsTables, groupApsRows, groupApsSummary } from './risk-aps-report.js'
import { columns, display } from './risk-data.js'
import { groupReportRows, summaryColumnLabels } from './risk-report.js'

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

function writeSheet(workbook, name, { heading, headers, records, values, highlight, headerHeight = 34 }) {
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
  sheet.getRow(headerRow).height = headerHeight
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

function addCharts(workbook, { charts, values }, scope, isAps) {
  if (!isAps && !charts.length && !values.length) return
  const sheet = workbook.addWorksheet(sheetName(workbook, isAps ? 'Gráfico' : 'Gráficos'))
  ;[46, 16, 16, 17, 18, 18].forEach((width, index) => { sheet.getColumn(index + 1).width = width })
  const title = (row, text) => {
    sheet.mergeCells(row, 1, row, 6)
    const cell = sheet.getCell(row, 1)
    cell.value = text
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    fill(cell, '072A7E')
    sheet.getRow(row).height = 23
  }
  title(1, 'Gráficos do recorte')
  sheet.getCell('A2').value = 'UBS: ' + scope.unit
  sheet.getCell('A3').value = 'Equipe: ' + scope.team
  sheet.getRow(5).values = ['Indicador', 'Quantidade', 'Base', 'Percentual']
  sheet.getRow(5).eachCell(cell => {
    fill(cell, '123C93')
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  })
  values.forEach(({ label, count, base }, index) => {
    const row = sheet.getRow(6 + index)
    row.values = [label, count, base, base ? count / base : null]
    row.getCell(4).numFmt = '0.0%'
  })
  let nextRow = 8 + values.length
  for (const { title: label, png, width, height } of charts) {
    title(nextRow, label)
    const image = workbook.addImage({ base64: png, extension: 'png' })
    sheet.addImage(image, { tl: { col: 0, row: nextRow }, ext: { width, height } })
    nextRow += 2 + Math.ceil(height / 20)
  }
}

export async function exportWorkbook({ rows, files, visible, summaryVisible, scope, mode, reportType, acceptsLocation, includeDetails, captureCharts, date, day }) {
  const { default: ExcelJS } = await import('exceljs')
  const workbook = new ExcelJS.Workbook()
  const isAps = reportType === 'aps'
  if (isAps && !files.some(file => file.source === 'gdi')) throw new Error('Importe o Cadastro de Usuários do GDI para gerar a Consolidação APS.')
  const split = mode.startsWith('split') || (isAps && includeDetails)
  const grouped = split || (!isAps && mode !== 'patients')
  const groups = grouped ? groupReportRows(rows, files, mode, acceptsLocation) : []
  if (grouped && !groups.length) throw new Error('Não há registros no recorte escolhido.')
  const headings = (title, location) => [title, 'UBS: ' + location.unit, 'Equipe: ' + location.team, 'Exportação: ' + date]
  const individualValue = (row, key) => {
    if (isAps && key === 'pregnancy') return row.activePregnancy
    return row[key]
  }
  const individualHeader = key => {
    if (isAps && key === 'pregnancy') return 'Gestantes'
    if (isAps && key === 'homeCare') return 'Acamado/Domiciliado'
    return columns[key]
  }
  const patients = (name, records, location, keys = visible) => writeSheet(workbook, name, {
    heading: headings(isAps ? 'Consolidação APS' : 'Perfil de risco por UBS', location),
    headers: keys.map(individualHeader),
    records, values: record => keys.map(key => typeof record[key] === 'boolean' ? (individualValue(record, key) ? 'Sim' : '') : display(record, key)),
    highlight: (record, index) => individualValue(record, keys[index]) === true,
  })
  if (isAps) {
    const aggregates = groupApsRows(rows, files, mode, acceptsLocation, day)
    const consolidated = groupApsSummary(rows, files, mode, acceptsLocation)
    writeSheet(workbook, 'Geral Consolidado', {
      heading: [...headings('Geral Consolidado', scope), 'Os cruzamentos de Acamado/Domiciliado usam os marcadores do Geral Individual e a idade registrada para 60 anos ou mais. Vínculos com múltiplas UBS ou equipes aparecem em linhas próprias.'],
      headers: apsSummaryColumns.map(({ label }) => label),
      records: consolidated,
      values: group => [group.unit, group.team, ...apsSummaryColumns.slice(2).map(({ key }) => group.totals[key] ?? null)],
      headerHeight: 65,
    })
    patients('Geral Individual', rows, scope, Object.keys(columns))
    for (const { name, title = name, headers, values } of apsTables) {
      writeSheet(workbook, name, {
        heading: [...headings(title, scope), 'Base: usuários cadastrados no GDI, sem puérperas. Faixas exigem dados válidos. Células vazias indicam fonte ausente ou classificação indisponível.'],
        headers: ['UBS', 'Equipe', ...headers],
        records: aggregates,
        values: group => [group.unit, group.team, ...values(group)],
        headerHeight: 40,
      })
    }
    const base = consolidated.reduce((total, group) => total + (group.totals.gdi ?? 0), 0)
    const chartData = apsSummaryColumns.slice(2).filter(({ key, keys }) => !keys &&
      consolidated.some(group => group.totals[key] != null)).map(({ key, label }) => ({
        key, label, base: key === 'homeCare' ? rows.length : base,
        count: consolidated.reduce((total, group) => total + (group.totals[key] ?? 0), 0),
      }))
    const chart = captureCharts ? await captureCharts(chartData) : { charts: [], values: chartData }
    addCharts(workbook, chart, scope, true)
    writeSheet(workbook, 'Domiciliado e Acamado', {
      heading: [...headings('Domiciliado/Acamado', scope), 'Base: pessoas marcadas no Geral Individual, inclusive sem cadastro no GDI. Cada pessoa com múltiplos vínculos é contada uma vez na linha da combinação de UBS e equipes.'],
      headers: ['UBS', 'Equipe', 'Total somente Acamados/Domiciliados'],
      records: consolidated,
      values: group => [group.unit, group.team, group.totals.homeCare ?? null],
      headerHeight: 40,
    })
  } else if (mode === 'patients') patients('Usuários', rows, scope)
  if (split) {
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
  if (!isAps && captureCharts) addCharts(workbook, await captureCharts(), scope, false)
  const buffer = await workbook.xlsx.writeBuffer()
  const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
  return { url, name: isAps ? 'Consolidado APS.xlsx' : 'Perfil_de_risco_APS_' + day + '.xlsx' }
}
