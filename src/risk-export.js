import { columns, display } from './risk-data'

export async function exportWorkbook({ rows, visible, scope, date, day }) {
  if (rows.length > 1048571) throw new Error('Limite de linhas do Excel excedido')
  const { default: ExcelJS } = await import('exceljs')
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Pacientes', { views: [{ state: 'frozen', ySplit: 5 }] })
  const color = (cell, rgb) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + rgb } }
  }
  const heading = [
    'Perfil de risco por UBS',
    'UBS: ' + scope.unit,
    'Equipe: ' + scope.team,
    'Exportação: ' + date,
  ]
  heading.forEach((value, index) => {
    const row = index + 1
    if (visible.length > 1) sheet.mergeCells(row, 1, row, visible.length)
    const cell = sheet.getCell(row, 1)
    cell.value = value
    cell.font = { bold: index === 0, size: index === 0 ? 16 : 11, color: { argb: 'FFFFFFFF' } }
    cell.alignment = { vertical: 'middle', wrapText: true }
    color(cell, '072A7E')
    sheet.getRow(row).height = index === 0 ? 28 : 30
  })
  sheet.addRow(visible.map(key => columns[key])).eachCell(cell => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    color(cell, '123C93')
  })
  sheet.getRow(5).height = 22
  const widths = visible.map(key => Math.max(16, columns[key].length + 4))
  rows.forEach((record, index) => {
    const row = sheet.addRow(visible.map(key => display(record, key)))
    row.eachCell({ includeEmpty: true }, (cell, col) => {
      widths[col - 1] = Math.min(60, Math.max(widths[col - 1], String(cell.value ?? '').length + 3))
      if (record[visible[col - 1]] === true) {
        color(cell, 'E4F4E8')
        cell.font = { bold: true, color: { argb: 'FF11652C' } }
      } else if (index % 2) color(cell, 'F1F5FA')
      cell.alignment = { vertical: 'middle', wrapText: true }
    })
  })
  widths.forEach((width, index) => { sheet.getColumn(index + 1).width = width })
  sheet.autoFilter = { from: { row: 5, column: 1 }, to: { row: rows.length + 5, column: visible.length } }
  const buffer = await workbook.xlsx.writeBuffer()
  const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'Perfil_de_risco_APS_' + day + '.xlsx'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
