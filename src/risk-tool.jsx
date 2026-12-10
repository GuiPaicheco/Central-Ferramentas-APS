import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowUp, ArrowDown, ArrowUpDown, Download, FileSpreadsheet, GripVertical, RotateCcw, ShieldCheck, Trash2, Upload } from 'lucide-react'
import { Brand } from './dashboard'
import IndicatorChart, { chartTypes } from './risk-indicator-chart'
import { summaryColumns, summaryColumnLabels } from './risk-report'
import { sources, metrics, columns, findHeader, collectRecords, readHomeCareReport, consolidate, countMetrics, filterPatients, territoryFilter, territoryTeamKey, NO_UNIT_FILTER, localDate, display } from './risk-data'
import './styles.css'
import './risk.css'

const defaultColumns = Object.keys(columns)
const defaultSummaryColumns = summaryColumns.map(column => column.key)
const detailLayouts = [
  ['patients', 'Todos os usuários em uma aba'],
  ['split-unit', 'Uma aba por UBS'],
  ['split-team', 'Uma aba por equipe'],
]
const summaryLayouts = [
  ['summary-unit', 'Agrupar por UBS'],
  ['summary-team', 'Agrupar por equipe'],
]
const pageSize = 50
const isFileDrag = event => event.dataTransfer.types.includes('Files')
const number = new Intl.NumberFormat('pt-BR')
const percent = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 })
const shareLabel = (count, total) => total ? percent.format(count / total) : '—'
const dateTime = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo',
})
const collator = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' })

async function loadImport(file, source) {
  const reader = await import('xlsx')
  const bytes = new Uint8Array(await file.arrayBuffer())
  const isText = /\.(csv|tsv)$/i.test(file.name)
  let data = bytes
  if (isText) {
    try {
      data = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    } catch {
      data = new TextDecoder('windows-1252').decode(bytes)
    }
  }
  const workbook = reader.read(data, { type: isText ? 'string' : 'array', raw: true, cellDates: true, dense: true })
  const date1904 = Boolean(workbook.Workbook?.WBProps?.date1904)
  let best = null
  const homeCareRecords = []
  let recognizedHomeCare = false
  for (const sheet of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheet]
    if (!worksheet['!ref']) continue
    const range = reader.utils.decode_range(worksheet['!ref'])
    const dense = Array.isArray(worksheet) ? worksheet : worksheet['!data']
    const cell = dense
      ? (row, column) => dense[row]?.[column]?.v
      : (row, column) => worksheet[reader.utils.encode_cell({ r: row, c: column })]?.v

    if (source === 'homeCareReport') {
      const records = readHomeCareReport(range, cell, date1904)
      if (records !== null) {
        recognizedHomeCare = true
        for (const record of records) homeCareRecords.push(record)
      }
      continue
    }

    let header
    for (let start = range.s.r; start <= range.e.r && !header; start += 60) {
      const rows = Array.from({ length: Math.min(60, range.e.r - start + 1) }, (_, offset) =>
        Array.from({ length: range.e.c - range.s.c + 1 }, (_, column) => cell(start + offset, range.s.c + column)))
      const found = findHeader(rows)
      if (found) header = { ...found, header: start + found.header }
    }
    if (!header) continue
    const records = collectRecords(header.header + 1, range.e.r + 1,
      (row, column) => cell(row, range.s.c + column), header.mapping, date1904, source)
    const candidate = { ...header, records }
    if (!best || Number(records.length > 0) > Number(best.records.length > 0) ||
        (Boolean(records.length) === Boolean(best.records.length) && header.score > best.score)) best = candidate
  }
  if (source === 'homeCareReport') {
    if (!recognizedHomeCare) throw new Error('Cabeçalho de domiciliados e acamados não encontrado.')
    if (!homeCareRecords.length) throw new Error('Nenhum cidadão identificado no relatório de domiciliados e acamados.')
    return { id: crypto.randomUUID(), source, name: file.name, records: homeCareRecords, hasHomeCare: true, hasPregnancy: false }
  }
  if (!best) throw new Error('Não encontrei colunas de nome, CPF ou CNS no arquivo.')
  const { mapping, records } = best
  return {
    id: crypto.randomUUID(), source, name: file.name, records,
    hasHomeCare: ['homeCare', 'domiciled', 'bedridden'].some(key => mapping[key] >= 0),
    hasPregnancy: source === 'pregnancy' && ['pregnant', 'pregnancyStart', 'gestationalAge']
      .some(key => mapping[key] >= 0),
  }
}

function TerritoryOptions({ label, allLabel, options, selected, onChange }) {
  return <details className="risk-territory-options">
    <summary>{label} · {selected.length ? `${selected.length} selecionadas` : allLabel}</summary>
    <div className="risk-territory-list" role="group" aria-label={label}>
      <button type="button" className="risk-button" onClick={() => onChange([])} disabled={!selected.length}>{allLabel}</button>
      {options.map(({ value, text }) => <label key={value}>
        <input type="checkbox" checked={selected.includes(value)} onChange={event =>
          onChange(event.target.checked ? [...selected, value] : selected.filter(item => item !== value))} />
        {text}
      </label>)}
    </div>
  </details>
}

function teamOptions(locations, units) {
  const matchesUnit = territoryFilter(units, [])
  const teams = new Map()
  for (const location of locations) {
    if (!location.team || !matchesUnit(location)) continue
    teams.set(territoryTeamKey(location), `${location.team} · ${location.unit || 'Sem UBS informada'}`)
  }
  return [...teams].map(([value, text]) => ({ value, text })).sort((a, b) => collator.compare(a.text, b.text))
}

function Territory({ locations, hasUnassigned, units, teams, onUnitsChange, onTeamsChange }) {
  const unitOptions = [...new Set(locations.map(location => location.unit).filter(Boolean))]
    .sort(collator.compare).map(value => ({ value, text: value }))
  if (hasUnassigned) unitOptions.push({ value: NO_UNIT_FILTER, text: 'Sem UBS informada' })
  return <div className="risk-fields risk-territory">
    <TerritoryOptions label="UBS" allLabel="Todas as UBS" options={unitOptions} selected={units} onChange={onUnitsChange} />
    <TerritoryOptions label="Equipes" allLabel="Todas as equipes" options={teamOptions(locations, units)} selected={teams} onChange={onTeamsChange} />
  </div>
}

export default function RiskTool() {
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState(false)
  const [dropSource, setDropSource] = useState(null)
  const [importProgress, setImportProgress] = useState(null)
  const [failedImports, setFailedImports] = useState([])
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [reportType, setReportType] = useState('individual')
  const isAps = reportType === 'aps'
  const [detailLayout, setDetailLayout] = useState('patients')
  const [summaryLayout, setSummaryLayout] = useState('summary-team')
  const [includeDetails, setIncludeDetails] = useState(false)
  const [includeChart, setIncludeChart] = useState(true)
  const exportMode = reportType === 'individual' ? detailLayout : summaryLayout
  const [summaryOrder, setSummaryOrder] = useState(defaultSummaryColumns)
  const [indicatorHistory, setIndicatorHistory] = useState([])
  const [error, setError] = useState('')
  const [columnOrder, setColumnOrder] = useState(defaultColumns)
  const [sort, setSort] = useState({ key: 'name', direction: 1 })
  const [units, setUnits] = useState([])
  const [teams, setTeams] = useState([])
  const [conditions, setConditions] = useState([])
  const [page, setPage] = useState(0)
  const [download, setDownload] = useState(null)
  const [exportError, setExportError] = useState('')
  const [exporting, setExporting] = useState(false)
  useEffect(() => {
    if (download) return () => URL.revokeObjectURL(download.url)
  }, [download])
  const today = localDate(new Date())
  const rows = useMemo(() => consolidate(files, today), [files, today])
  const available = useMemo(() => defaultColumns.filter(key => {
    if (!files.length) return ['name', 'cpf', 'birth', 'age'].includes(key)
    if (Object.hasOwn(metrics, key)) return key === 'homeCare'
      ? files.some(file => file.hasHomeCare)
      : files.some(file => file.source === key)
    return rows.some(row => key === 'age' ? row.age !== null : Boolean(row[key]))
  }), [files, rows])
  const selected = columnOrder.filter(key => available.includes(key))
  const visible = selected.length ? selected : available
  const isSummary = reportType === 'summary'
  const summaryOptions = defaultSummaryColumns.filter(key => key !== 'team' || exportMode === 'summary-team')
  const summarySelection = summaryOrder.filter(key => summaryOptions.includes(key))
  const summaryVisible = summarySelection.length ? summarySelection : summaryOptions
  const sortKey = visible.includes(sort.key) ? sort.key : visible[0]
  const locations = useMemo(() => rows.flatMap(row => row.locations), [rows])
  const unassigned = useMemo(() => rows.filter(row => !row.unit), [rows])
  const acceptsLocation = useMemo(() => territoryFilter(units, teams), [units, teams])
  const conditionOptions = available.filter(key => key !== 'gdi' && Object.hasOwn(metrics, key))
  const activeConditions = conditions.filter(key => conditionOptions.includes(key))
  const filtered = useMemo(() => filterPatients(isAps ? rows.filter(row => !row.postpartum) : rows, { units, teams, conditions, available }),
    [rows, units, teams, conditions, available, isAps])
  const sorted = useMemo(() => [...filtered].sort((a, b) => {
    const left = sortKey === 'birth' ? a.birth : display(a, sortKey)
    const right = sortKey === 'birth' ? b.birth : display(b, sortKey)
    if (!left || !right) return Number(!left) - Number(!right)
    return sort.direction * collator.compare(left, right)
  }), [filtered, sortKey, sort.direction])
  const counts = useMemo(() => countMetrics(filtered, files, { acceptsLocation }), [filtered, files, acceptsLocation])
  const availableMetrics = Object.entries(metrics).filter(([key]) => counts[key] !== null)
  const usesGdiBase = counts.gdi !== null
  const percentBase = usesGdiBase ? counts.gdi : filtered.length
  const unassignedCount = filtered.filter(row => !row.unit).length
  const review = filtered.filter(row => row.identityReview).length
  const percentageDetail = key => percentBase
    ? `${number.format(counts[key])} de ${number.format(percentBase)} ${usesGdiBase ? 'cadastros no GDI' : 'registros consolidados'}`
    : 'Sem registros na base do percentual'
  const birthReview = filtered.filter(row => row.review && !row.identityReview).length
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const current = Math.min(page, pages - 1)
  const scope = useMemo(() => {
    const unitNames = new Set()
    const teamNames = new Set()
    for (const row of filtered) {
      if (!row.unit && !teams.length) unitNames.add('Sem UBS informada')
      for (const location of row.locations) {
        if (!acceptsLocation(location)) continue
        if (location.unit) unitNames.add(location.unit)
        if (location.team) teamNames.add(location.team)
      }
    }
    return {
      unit: [...unitNames].sort(collator.compare).join(' · ') || 'Não informada',
      team: [...teamNames].sort(collator.compare).join(' · ') || 'Não informada',
    }
  }, [filtered, teams, acceptsLocation])

  const territory = rows.length > 0 && <Territory locations={locations} hasUnassigned={unassigned.length > 0}
    units={units} teams={teams} onUnitsChange={next => {
      const allowedTeams = new Set(teamOptions(locations, next).map(option => option.value))
      setUnits(next)
      setTeams(previous => previous.filter(key => allowedTeams.has(key)))
      setPage(0)
    }} onTeamsChange={next => { setTeams(next); setPage(0) }} />

  async function importFiles(selection, source) {
    setBusy(true)
    setError('')
    setFailedImports([])
    const imported = []
    const failures = []
    try {
      for (const [index, file] of selection.entries()) {
        setImportProgress({ current: index + 1, total: selection.length })
        try {
          imported.push(await loadImport(file, source))
        } catch (err) {
          const reason = source === 'homeCareReport' && /^(Cabeçalho de domiciliados|Nenhum cidadão identificado)/.test(err.message)
            ? err.message
            : err.message === 'Não encontrei colunas de nome, CPF ou CNS no arquivo.'
            ? err.message
            : 'Confira o formato e se o arquivo está protegido.'
          failures.push(file.name + ' · ' + reason)
        }
      }
      if (imported.length) {
        setFiles(previous => [...previous, ...imported])
        setPage(0)
      }
      setFailedImports(failures)
    } finally {
      setImportProgress(null)
      setBusy(false)
    }
  }

  function removeFile(id) {
    setDownload(null)
    setExportError('')
    const remaining = files.filter(file => file.id !== id)
    setFiles(remaining)
    setConditions(previous => previous.filter(key => remaining.some(file =>
      key === 'homeCare' ? file.hasHomeCare : file.source === key)))
    setPage(0)
    setUnits([])
    setTeams([])
  }

  function moveColumn(from, to) {
    if (!visible.includes(from) || !visible.includes(to) || from === to) return
    const order = selected.length ? columnOrder : defaultColumns
    const next = order.filter(key => key !== from)
    next.splice(order.indexOf(to), 0, from)
    setColumnOrder(next)
  }

  function hideColumn(key) {
    const order = selected.length ? columnOrder : defaultColumns
    setColumnOrder(order.filter(column => column !== key))
    if (sortKey === key) setSort({ key: visible.find(column => column !== key), direction: 1 })
  }

  const chartScopeKey = JSON.stringify([[...units].sort(), [...teams].sort(), [...activeConditions].sort(), usesGdiBase, reportType === 'aps'])

  async function captureCharts(data) {
    const [{ createRoot }, { flushSync }, { toCanvas }] = await Promise.all([
      import('react-dom/client'), import('react-dom'), import('html-to-image'),
    ])
    const host = document.createElement('div')
    host.style.cssText = 'position: fixed; left: -10000px; top: 0; width: 760px;'
    host.setAttribute('aria-hidden', 'true')
    document.body.append(host)
    const root = createRoot(host)
    const values = data ?? availableMetrics.map(([key, label]) => ({ key, label, count: counts[key], base: percentBase }))
    const total = values[0]?.base ?? 0
    const metrics = values.map(({ key, label }) => [key, label])
    const countsByKey = Object.fromEntries(values.map(({ key, count }) => [key, count]))
    const history = indicatorHistory.filter(snapshot => snapshot.scopeKey === chartScopeKey)
    const charts = []
    try {
      for (const [type, title] of chartTypes) {
        const historical = type === 'ribbon' || type === 'slope'
        if (historical ? history.length < 2 : !total) continue
        flushSync(() => root.render(<IndicatorChart key={type} exportType={type} metrics={metrics}
          counts={countsByKey} total={total} detail={key => number.format(countsByKey[key])}
          scopeKey={chartScopeKey} today={today} history={history} />))
        const canvas = await toCanvas(host.firstElementChild, {
          pixelRatio: 1.5, skipFonts: true, backgroundColor: '#f8fafc',
        })
        if (!canvas.width || !canvas.height) throw new Error('Gráfico indisponível neste recorte.')
        charts.push({ title: historical ? title + ' · histórico da prévia' : title, png: canvas.toDataURL('image/png'), width: 760, height: Math.ceil(760 * canvas.height / canvas.width) })
      }
      return { charts, values }
    } finally {
      root.unmount()
      host.remove()
    }
  }

  async function exportFile() {
    if (busy) return
    setExportError('')
    if (!sorted.length) {
      setExportError('Nenhum usuário no recorte. Ajuste os filtros de UBS, equipe ou condição para exportar.')
      return
    }
    if (isAps && !files.some(file => file.source === 'gdi')) {
      setExportError('Importe o Cadastro de Usuários do GDI ou selecione Planilha Individual para exportar.')
      setSettingsOpen(true)
      return
    }
    setDownload(null)
    setExporting(true)
    setBusy(true)
    try {
      const date = new Date()
      const { exportWorkbook } = await import('./risk-export')
      const file = await exportWorkbook({
        rows: sorted, files, visible, summaryVisible, scope, mode: exportMode, reportType, acceptsLocation, includeDetails,
        captureCharts: includeChart ? captureCharts : undefined,
        date: dateTime.format(date), day: localDate(date),
      })
      setDownload({ ...file, date: dateTime.format(date) })
      const link = document.createElement('a')
      link.href = file.url
      link.download = file.name
      document.body.append(link)
      try {
        link.click()
      } finally {
        link.remove()
      }
    } catch (error) {
      const knownErrors = ['Gráfico indisponível neste recorte.', 'Não há registros no recorte escolhido.', 'Limite de linhas do Excel excedido.']
      setExportError(knownErrors.includes(error.message) ? error.message : 'Não foi possível gerar ou baixar o Excel. Tente novamente.')
    } finally {
      setExporting(false)
      setBusy(false)
    }
  }

  return <>
    <header className="risk-topbar border-b border-slate-200 bg-white">
      <div className="shell flex flex-wrap items-center justify-between gap-4 py-3">
        <div className="flex min-w-0 items-center gap-3"><Brand /><div className="border-l border-slate-200 pl-3 text-xs">
          <p className="font-bold text-blue-950">Diretoria IV de Atenção Primária à Saúde</p>
          <p className="text-slate-600">Secretaria Municipal de Saúde</p>
        </div></div>
        <a className="inline-flex items-center gap-2 text-sm font-semibold text-blue-950" href="/#catalogo"><ArrowLeft size={16} /> Voltar à Central</a>
      </div>
    </header>
    <main className="risk-tool" onDragOver={event => {
      if (isFileDrag(event) && !event.defaultPrevented) {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'none'
      }
    }} onDrop={event => { if (isFileDrag(event)) event.preventDefault() }}>
      <section className="hero risk-hero text-white">
        <div className="shell">
          <p className="text-sm font-semibold text-blue-100">Sistemas Internos · Perfil de risco por UBS</p>
          <h1 className="risk-title font-bold tracking-tight">Planilha - Painel</h1>
          <p className="risk-intro max-w-2xl text-blue-100">Importe planilhas do GDI e do Painel de Monitoramento, reúna os dados de cada usuário em uma única linha, acompanhe os indicadores por UBS e equipe e exporte o recorte em Excel.</p>
        </div>
      </section>
      <div className="shell risk-stack">
        <section className="risk-panel risk-import-panel" aria-labelledby="import-title">
          <div className="risk-heading">
            <div><h2 id="import-title"><Upload size={20} /> Importar planilhas</h2>
              <p className="risk-muted">Arraste os arquivos para a fonte correspondente ou clique para selecionar. Formatos aceitos: XLSX, XLS, CSV, TSV e ODS.</p></div>
            <a className="risk-source" href="http://sigss.betim.mg.gov.br/statistical-monitoring/new-finance" target="_blank" rel="noreferrer">Painel de Monitoramento ↗</a>
          </div>
          <div className="risk-imports">
            {Object.entries(sources).map(([key, label]) => <div key={key} className="risk-import">
              <label className="risk-file-pick" data-drag-over={dropSource === key && !busy ? 'true' : undefined}
                onDragOver={event => {
                  if (!isFileDrag(event)) return
                  event.preventDefault()
                  event.dataTransfer.dropEffect = busy ? 'none' : 'copy'
                  if (!busy) setDropSource(key)
                }}
                onDragLeave={event => {
                  if (!event.currentTarget.contains(event.relatedTarget)) {
                    setDropSource(current => current === key ? null : current)
                  }
                }}
                onDrop={event => {
                  if (!isFileDrag(event)) return
                  event.preventDefault()
                  setDropSource(null)
                  const selection = Array.from(event.dataTransfer.files)
                  if (!busy && selection.length) importFiles(selection, key)
                }}>
                <FileSpreadsheet size={17} aria-hidden="true" /><span>{label}</span>
                <input type="file" multiple className="sr-only" disabled={busy} accept=".xlsx,.xls,.csv,.tsv,.ods" aria-label={'Importar ' + label}
                  onChange={event => { const selection = Array.from(event.target.files ?? []); event.target.value = ''; if (selection.length) importFiles(selection, key) }} />
              </label>
              {files.filter(file => file.source === key).map(file => <div key={file.id} className="risk-file">
                <span title={file.name}>{file.name} · {number.format(file.records.length)} linhas</span>
                <button type="button" title="Remover arquivo" aria-label={'Remover ' + file.name} onClick={() => removeFile(file.id)}><Trash2 size={15} /></button>
              </div>)}
            </div>)}
          </div>
          <p className="risk-local"><ShieldCheck size={16} /> Os arquivos são processados nesta aba. Atualizar ou fechar a página limpa os dados importados.</p>
        </section>
        {error && <p role="alert" className="risk-error">{error}</p>}
        {failedImports.length > 0 && <div role="alert" className="risk-error">
          <p>Arquivos que não puderam ser importados</p>
          <ul className="list-disc pl-5">{failedImports.map((message, index) => <li key={index}>{message}</li>)}</ul>
        </div>}
        {busy && <p role="status" className="risk-muted">{importProgress
          ? `Importando arquivo ${importProgress.current} de ${importProgress.total}…`
          : 'Processando planilha…'}</p>}
        <section className="risk-panel risk-preview" aria-labelledby="table-title">
          <div className="risk-heading"><div><h2 id="table-title">Prévia da planilha</h2>
            <p className="risk-muted" aria-live="polite">{number.format(sorted.length)} linhas no recorte{review ? ' · ' + number.format(review) + ' linhas para revisar' : ''}{birthReview ? ' · ' + number.format(birthReview) + ' com nascimento divergente' : ''}.</p>
          </div>{territory}</div>
          {conditionOptions.length > 0 && <fieldset className="risk-condition-filter">
            <legend>Filtrar por condição ou grupo</legend>
            <p className="risk-muted">Ao marcar mais de uma opção, serão exibidos os usuários que atendem a todas.</p>
            <div className="risk-condition-options">
              {conditionOptions.map(key => <button key={key} type="button" className="risk-button"
                aria-pressed={activeConditions.includes(key)} onClick={() => {
                  setConditions(previous => previous.includes(key) ? previous.filter(item => item !== key) : [...previous, key])
                  setPage(0)
                }}>{key === 'diabetes' ? 'Diabetes' : metrics[key]}</button>)}
              {activeConditions.length > 0 && <button type="button" className="risk-button"
                onClick={() => { setConditions([]); setPage(0) }}>Limpar condições</button>}
            </div>
          </fieldset>}
          {files.length > 0 && <section className="mb-4" aria-labelledby="risk-indicators-title">
            <h3 id="risk-indicators-title">Indicadores do recorte</h3>
            <p className="risk-muted mb-3">
              Base dos percentuais: {number.format(percentBase)} {usesGdiBase ? 'cadastros no GDI' : 'registros na prévia consolidada'} no recorte.
              {' Os indicadores das planilhas contam as linhas de origem no recorte, inclusive as que precisam de revisão.'}
              {' Uma pessoa pode aparecer em mais de um grupo.'}
            </p>
            {!units.length && unassignedCount > 0 && <p className="risk-muted mb-3">
              Este recorte inclui {number.format(unassignedCount)} {unassignedCount === 1 ? 'registro sem UBS informada' : 'registros sem UBS informada'}.
              Esses registros ficam disponíveis no filtro “Sem UBS informada”.
            </p>}
            <div className="risk-metrics" aria-live="polite">
              {availableMetrics.map(([key, label]) => <div key={key} className="risk-panel risk-metric">
                <strong>{number.format(counts[key])}</strong><span>{label}</span>
                <small>{shareLabel(counts[key], percentBase)} · {percentageDetail(key)}</small>
                {key === 'pregnancy' && files.some(file => file.hasPregnancy) && <small>{counts.activePregnancy} com gestação ativa indicada</small>}
              </div>)}
            </div>
            <IndicatorChart metrics={availableMetrics} counts={counts} total={percentBase}
              detail={percentageDetail} today={today} history={indicatorHistory} setHistory={setIndicatorHistory}
              scopeKey={chartScopeKey} />
          </section>}
          {sorted.length > 0 && <div className="risk-mobile-sort risk-fields">
            <label>Ordenar por<select value={sortKey} onChange={event => { setSort({ ...sort, key: event.target.value }); setPage(0) }}>
              {visible.map(key => <option key={key} value={key}>{columns[key]}</option>)}
            </select></label>
            <label>Ordem<select value={sort.direction} onChange={event => { setSort({ key: sortKey, direction: Number(event.target.value) }); setPage(0) }}>
              <option value={1}>Crescente</option><option value={-1}>Decrescente</option>
            </select></label>
          </div>}
          <div className="risk-table" tabIndex="0" role="region" aria-label="Prévia da planilha">
            <table role="table"><thead role="rowgroup"><tr role="row">{visible.map(key => {
              const SortIcon = sortKey !== key ? ArrowUpDown : sort.direction === 1 ? ArrowUp : ArrowDown
              return <th role="columnheader" key={key} scope="col" aria-sort={sortKey === key ? (sort.direction === 1 ? 'ascending' : 'descending') : undefined}>
                <button onClick={() => { setSort({ key, direction: sortKey === key ? -sort.direction : 1 }); setPage(0) }}><span>{columns[key]}</span> <SortIcon size={14} /></button><span className="risk-mobile-heading">{columns[key]}</span>
              </th>
            })}</tr></thead>
            <tbody role="rowgroup">{sorted.length ? sorted.slice(current * pageSize, (current + 1) * pageSize).map((row, index) =>
              <tr role="row" key={index}>{visible.map(key => <td role="cell" key={key} data-yes={row[key] === true || undefined}>
                <span className="risk-cell-label" aria-hidden="true">{columns[key]}</span><span>{display(row, key) || '—'}</span>
              </td>)}</tr>
            ) : <tr role="row" className="risk-empty-row"><td role="cell" colSpan={visible.length}>{files.length ? 'Nenhum registro no recorte selecionado.' : 'Importe uma planilha para preencher a prévia.'}</td></tr>}</tbody></table>
          </div>
          {pages > 1 && <div className="risk-actions">
            <button className="risk-button" disabled={!current} onClick={() => setPage(current - 1)}>Anterior</button>
            <span>Página {current + 1} de {pages}</span>
            <button className="risk-button" disabled={current + 1 === pages} onClick={() => setPage(current + 1)}>Próxima</button>
          </div>}
          {files.length === 1 && <p className="risk-muted">Importe outra planilha para cruzar os registros por CPF ou CNS.</p>}
        </section>
        {files.length > 0 && <section className="risk-panel risk-settings" aria-labelledby="settings-title">
          <div className="risk-heading">
            <h2 id="settings-title">
              <button type="button" aria-expanded={settingsOpen} aria-controls="risk-settings-body"
                onClick={() => setSettingsOpen(open => !open)}>
                {settingsOpen ? <ArrowUp size={16} /> : <ArrowDown size={16} />} Configurar planilha final
              </button>
            </h2>
            <button type="button" className="risk-button risk-primary" onClick={exportFile} disabled={busy}>
              <Download size={17} /> {exporting ? 'Gerando Excel…' : 'Exportar Excel'}
            </button>
          </div>
          {exportError && <p role="alert" className="risk-error">{exportError}</p>}
          {exporting && <p role="status" className="risk-muted">Gerando Excel…</p>}
          {download && <a className="risk-button" href={download.url} download={download.name}>Baixar Excel gerado</a>}
          <div id="risk-settings-body" className="risk-settings-body" hidden={!settingsOpen} tabIndex={settingsOpen ? 0 : undefined}>
            <dl className="risk-meta">
              <div><dt>UBS</dt><dd>{scope.unit}</dd></div><div><dt>Equipe</dt><dd>{scope.team}</dd></div>
              <div><dt>Última exportação</dt><dd>{download?.date || 'Aguardando exportação'}</dd></div>
            </dl>
            <div className="risk-fields risk-export-fields">
              <label>Tipo de planilha<select value={reportType} onChange={event => { setReportType(event.target.value); setPage(0) }}>
                <option value="individual">Planilha Individual</option>
                <option value="summary">Resumo de indicadores</option>
                <option value="aps">Consolidação APS</option>
              </select></label>
              {reportType === 'individual' ? <label>Organização dos registros<select value={detailLayout} onChange={event => setDetailLayout(event.target.value)}>
                {detailLayouts.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select></label> : <label>Agrupamento dos indicadores<select value={summaryLayout} onChange={event => setSummaryLayout(event.target.value)}>
                {summaryLayouts.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select></label>}
              {isAps && <label className="risk-export-checkbox"><input type="checkbox" checked={includeDetails}
                onChange={event => setIncludeDetails(event.target.checked)} /> Criar abas individuais por {summaryLayout.endsWith('-unit') ? 'UBS' : 'equipe'}</label>}
              <label className="risk-export-checkbox"><input type="checkbox" checked={includeChart}
                onChange={event => setIncludeChart(event.target.checked)} /> {isAps ? 'Incluir imagens dos gráficos' : 'Incluir aba Gráficos'}</label>
            </div>
            {includeChart && <p className="risk-muted">Os gráficos do recorte saem juntos no Excel. Os históricos exigem registros em pelo menos duas datas.</p>}
            {isAps ? <p className="risk-muted">A aba Geral Individual inclui todas as colunas. As abas temáticas de saúde usam o GDI e excluem puérperas. O Geral Consolidado cruza as fontes importadas. Domiciliado e Acamado também inclui pessoas identificadas sem cadastro no GDI.</p> : isSummary ? <div className="risk-column-settings">
              <p className="risk-muted">Escolha as colunas do consolidado e use as setas para ajustar a ordem.</p>
              <button type="button" className="risk-button" onClick={() => setSummaryOrder(defaultSummaryColumns)}>
                <RotateCcw size={15} /> Restaurar colunas do consolidado
              </button>
              <ul className="risk-chips">
                {summaryVisible.map((key, index) => <li key={key}>
                  <span>{summaryColumnLabels[key]}</span>
                  {[-1, 1].map(direction => {
                    const target = summaryVisible[index + direction]
                    const Icon = direction === -1 ? ArrowUp : ArrowDown
                    return <button key={direction} type="button" disabled={!target}
                      aria-label={`Mover ${summaryColumnLabels[key]} para ${direction === -1 ? 'antes' : 'depois'}`}
                      onClick={() => {
                        const order = [...(summarySelection.length ? summaryOrder : defaultSummaryColumns)]
                        const from = order.indexOf(key)
                        const to = order.indexOf(target)
                        ;[order[from], order[to]] = [order[to], order[from]]
                        setSummaryOrder(order)
                      }}><Icon size={14} /></button>
                  })}
                  <button type="button" disabled={summaryVisible.length === 1}
                    aria-label={'Ocultar ' + summaryColumnLabels[key]}
                    onClick={() => setSummaryOrder((summarySelection.length ? summaryOrder : defaultSummaryColumns).filter(column => column !== key))}>
                    <Trash2 size={14} />
                  </button>
                </li>)}
              </ul>
            </div> : <div className="risk-column-settings">
              <p className="risk-muted">Arraste para reordenar, use as setas para mover ou a lixeira para ocultar.</p>
              <button type="button" className="risk-button" onClick={() => { setColumnOrder(defaultColumns); setSort({ key: 'name', direction: 1 }); setPage(0) }}>
                <RotateCcw size={15} /> Restaurar padrão
              </button>
              <ul className="risk-chips">
                {visible.map((key, index) => <li key={key} draggable onDragStart={event => event.dataTransfer.setData('text/plain', key)}
                  onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); moveColumn(event.dataTransfer.getData('text/plain'), key) }}>
                  <GripVertical size={15} aria-hidden="true" /><span>{columns[key]}</span>
                  <button disabled={!index} aria-label={'Mover ' + columns[key] + ' para a esquerda'} onClick={() => moveColumn(key, visible[index - 1])}><ArrowUp size={14} /></button>
                  <button disabled={index === visible.length - 1} aria-label={'Mover ' + columns[key] + ' para a direita'} onClick={() => moveColumn(key, visible[index + 1])}><ArrowDown size={14} /></button>
                  <button disabled={visible.length === 1} aria-label={'Ocultar ' + columns[key]} onClick={() => hideColumn(key)}><Trash2 size={14} /></button>
                </li>)}
              </ul>
            </div>}
          </div>
        </section>}
      </div>
    </main>
  </>
}
