import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowUp, ArrowDown, ArrowUpDown, Download, FileSpreadsheet, GripVertical, RotateCcw, ShieldCheck, Trash2, Upload } from 'lucide-react'
import { Brand } from './dashboard'
import { sources, metrics, columns, mappingLabels, findHeader, suggestMapping, readRecords, consolidate, countMetrics, localDate, display, normalize } from './risk-data'
import './styles.css'
import './risk.css'

const defaultColumns = Object.keys(columns)
const pageSize = 50
const number = new Intl.NumberFormat('pt-BR')
const dateTime = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo',
})
const collator = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' })

function getDraft(workbook, sheet, reader, file, source, headerOverride) {
  const rows = reader.utils.sheet_to_json(workbook.Sheets[sheet], { header: 1, defval: '', blankrows: true })
  const header = headerOverride ?? findHeader(rows)
  return {
    workbook, sheet, reader, file, source, rows, header,
    mapping: suggestMapping(rows[header] ?? []), unit: '', team: '',
  }
}

async function loadDraft(file, source) {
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
  const workbook = reader.read(data, { type: isText ? 'string' : 'array', raw: true, cellDates: true })
  const sheet = workbook.SheetNames[0]
  if (!sheet) throw new Error('O arquivo não contém abas legíveis.')
  return getDraft(workbook, sheet, reader, file, source)
}

function ImportForm({ draft, setDraft, onImport }) {
  const { mapping, sheet, header, rows, source } = draft
  const headers = rows[header] ?? []
  const mappedIdentity = ['name', 'cpf', 'cns'].some(key => mapping[key] >= 0)
  const keys = Object.keys(mapping).filter(key => key !== 'pregnant' || source === 'pregnancy')
  return (
    <form className="risk-panel risk-map" onSubmit={event => { event.preventDefault(); onImport() }}>
      <h3>Conferir campos de {sources[source]}</h3>
      <p className="risk-muted">{draft.file.name}</p>
      <div className="risk-fields">
        <label>Aba<select value={sheet} onChange={event => setDraft(getDraft(draft.workbook, event.target.value, draft.reader, draft.file, source))}>
          {draft.workbook.SheetNames.map(name => <option key={name}>{name}</option>)}
        </select></label>
        <label>Linha do cabeçalho<input type="number" min="1" max={rows.length || 1} value={header + 1}
          onChange={event => {
            const index = event.target.valueAsNumber - 1
            if (Number.isInteger(index) && index >= 0 && index < rows.length) {
              setDraft({ ...draft, header: index, mapping: suggestMapping(rows[index]) })
            }
          }} /></label>
      </div>
      <div className="risk-fields">
        {keys.map(key => <label key={key}>{mappingLabels[key]}<select value={mapping[key]} onChange={event =>
          setDraft({ ...draft, mapping: { ...mapping, [key]: Number(event.target.value) } })}>
          <option value={-1}>Sem coluna</option>
          {headers.map((label, index) => <option key={index} value={index}>{index + 1} · {String(label ?? '').trim() || 'Sem título'}</option>)}
        </select></label>)}
        {['unit', 'team'].map(key => <label key={key}>{columns[key]} para linhas sem esse campo<input value={draft[key]} onChange={event =>
          setDraft({ ...draft, [key]: event.target.value })} /></label>)}
      </div>
      <p className="risk-muted">Mapeie CPF ou CNS para cruzar as fontes. Para identificar mulheres de 25 a 64 anos, mapeie nascimento ou idade.</p>
      <div className="risk-actions">
        <button type="button" className="risk-button" onClick={() => setDraft(null)}>Cancelar</button>
        <button className="risk-button risk-primary" disabled={!mappedIdentity}>Confirmar importação</button>
      </div>
    </form>
  )
}

function Territory({ locations, unit, team, setUnit, setTeam }) {
  const units = [...new Set(locations.map(location => location.unit).filter(Boolean))].sort(collator.compare)
  const teams = [...new Set(locations.filter(location => !unit || location.unit === unit).map(location => location.team).filter(Boolean))].sort(collator.compare)
  return <div className="risk-fields">
    <label>UBS<select value={unit} onChange={event => { setUnit(event.target.value); setTeam('') }}>
      <option value="">Todas as UBS</option>{units.map(value => <option key={value}>{value}</option>)}
    </select></label>
    <label>Equipe<select value={team} onChange={event => setTeam(event.target.value)}>
      <option value="">Todas as equipes</option>{teams.map(value => <option key={value}>{value}</option>)}
    </select></label>
  </div>
}

export default function RiskTool() {
  const [files, setFiles] = useState([])
  const [draft, setDraft] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [visible, setVisible] = useState(defaultColumns)
  const [sort, setSort] = useState({ key: 'name', direction: 1 })
  const [unit, setUnit] = useState('')
  const [team, setTeam] = useState('')
  const [page, setPage] = useState(0)
  const [exported, setExported] = useState(null)
  const today = localDate(new Date())
  const rows = useMemo(() => consolidate(files, today), [files, today])
  const locations = useMemo(() => rows.flatMap(row => row.locations), [rows])
  const filtered = useMemo(() => rows.filter(row => (!unit && !team) || row.locations.some(location =>
    (!unit || location.unit === unit) && (!team || location.team === team))), [rows, unit, team])
  const sorted = useMemo(() => [...filtered].sort((a, b) => {
    const left = sort.key === 'birth' ? a.birth : display(a, sort.key)
    const right = sort.key === 'birth' ? b.birth : display(b, sort.key)
    if (!left || !right) return Number(!left) - Number(!right)
    return sort.direction * collator.compare(left, right)
  }), [filtered, sort])
  const counts = useMemo(() => countMetrics(filtered, files), [filtered, files])
  const review = filtered.filter(row => row.review).length
  const unknownAge = filtered.filter(row => row.womenUnknownAge).length
  const activePregnancy = filtered.filter(row => !row.review && row.activePregnancy).length
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const current = Math.min(page, pages - 1)
  const selectedLocations = filtered.flatMap(row => row.locations)
    .filter(location => (!unit || location.unit === unit) && (!team || location.team === team))
  const scope = Object.fromEntries(['unit', 'team'].map(key => [key,
    [...new Set(selectedLocations.map(location => location[key]).filter(Boolean))].sort(collator.compare).join(' · ') || 'Não informada',
  ]))

  async function open(file, source) {
    setBusy(true)
    setError('')
    try {
      setDraft(await loadDraft(file, source))
    } catch {
      setError('Não foi possível abrir o arquivo. Verifique o formato e se ele está protegido por senha.')
    } finally {
      setBusy(false)
    }
  }

  function importFile() {
    const records = readRecords(draft.rows, draft, draft.source)
    if (!records.length && draft.rows.slice(draft.header + 1).some(row => row.some(value => String(value).trim()))) {
      setError('Nenhum registro identificado. Confira o cabeçalho e as colunas de nome, CPF ou CNS.')
      return
    }
    setFiles(previous => [...previous, {
      id: crypto.randomUUID(), source: draft.source, name: draft.file.name, records,
      hasHomeCare: ['homeCare', 'domiciled', 'bedridden'].some(key => draft.mapping[key] >= 0),
      hasPregnancy: draft.mapping.pregnant >= 0,
    }])
    setPage(0)
    setDraft(null)
    setError('')
  }

  function removeFile(id) {
    setFiles(previous => previous.filter(file => file.id !== id))
    setPage(0)
    setUnit('')
    setTeam('')
  }

  function moveColumn(from, to) {
    if (!visible.includes(from) || !visible.includes(to) || from === to) return
    const next = visible.filter(key => key !== from)
    next.splice(visible.indexOf(to), 0, from)
    setVisible(next)
  }

  function hideColumn(key) {
    const next = visible.filter(column => column !== key)
    setVisible(next)
    if (sort.key === key) setSort({ key: next[0], direction: 1 })
  }

  async function exportFile() {
    setBusy(true)
    setError('')
    try {
      const date = new Date()
      const { exportWorkbook } = await import('./risk-export')
      await exportWorkbook({ rows: sorted, visible, scope, date: dateTime.format(date), day: localDate(date) })
      setExported(dateTime.format(date))
    } catch {
      setError('Não foi possível gerar o Excel. Tente novamente.')
    } finally {
      setBusy(false)
    }
  }

  return <>
    <header className="border-b border-slate-200 bg-white">
      <div className="shell flex flex-wrap items-center justify-between gap-4 py-3">
        <div className="flex items-center gap-3"><Brand /><div className="border-l border-slate-200 pl-3 text-xs">
          <p className="font-bold text-blue-950">Diretoria IV de Atenção Primária à Saúde</p>
          <p className="text-slate-600">Secretaria Municipal de Saúde</p>
        </div></div>
        <a className="inline-flex items-center gap-2 text-sm font-semibold text-blue-950" href="/#catalogo"><ArrowLeft size={16} /> Voltar à Central</a>
      </div>
    </header>
    <main className="risk-tool">
      <section className="hero text-white">
        <div className="shell py-10 sm:py-14">
          <p className="text-sm font-semibold text-blue-100">Sistemas Internos · Perfil de risco por UBS</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-5xl">Planilha - Painel</h1>
          <p className="mt-3 max-w-2xl text-blue-100">Importe planilhas do GDI e do Painel de Monitoramento, reúna os dados de cada paciente em uma única linha, acompanhe os indicadores por UBS e equipe e exporte o recorte em Excel.</p>
        </div>
      </section>
      <div className="shell risk-stack py-7">
        <section className="risk-panel" aria-labelledby="import-title">
          <div className="risk-heading">
            <div><h2 id="import-title"><Upload size={20} /> Importar planilhas</h2>
              <p className="risk-muted">Selecione a fonte de cada arquivo. Formatos aceitos: XLSX, XLS, CSV, TSV e ODS.</p></div>
            <a className="risk-source" href="http://sigss.betim.mg.gov.br/statistical-monitoring/new-finance" target="_blank" rel="noreferrer">Painel de Monitoramento ↗</a>
          </div>
          <div className="risk-imports">
            {Object.entries(sources).map(([key, label]) => <div key={key} className="risk-import">
              <label className="risk-file-pick">
                <FileSpreadsheet size={17} aria-hidden="true" /><span>{label}</span>
                <input type="file" className="sr-only" disabled={busy || !!draft} accept=".xlsx,.xls,.csv,.tsv,.ods" aria-label={'Importar ' + label}
                  onChange={event => { const file = event.target.files[0]; event.target.value = ''; if (file) open(file, key) }} />
              </label>
              {files.filter(file => file.source === key).map(file => <div key={file.id} className="risk-file">
                <span title={file.name}>{file.name} · {number.format(file.records.length)} linhas</span>
                <button type="button" title="Remover arquivo" aria-label={'Remover ' + file.name} onClick={() => removeFile(file.id)}><Trash2 size={15} /></button>
              </div>)}
            </div>)}
          </div>
          <p className="risk-local"><ShieldCheck size={16} /> Os arquivos são processados nesta aba. Atualizar ou fechar a página limpa os dados importados.</p>
        </section>
        {draft && <ImportForm draft={draft} setDraft={setDraft} onImport={importFile} />}
        {error && <p role="alert" className="risk-error">{error}</p>}
        {busy && <p role="status" className="risk-muted">Processando planilha…</p>}
        <section aria-labelledby="summary-title">
          <div className="risk-heading"><div><h2 id="summary-title">Indicadores do recorte</h2>
            <p className="risk-muted">Contagens por paciente identificado. Os grupos podem se sobrepor. “—” indica fonte ou campo ainda indisponível.</p></div>
            <Territory locations={locations} unit={unit} team={team} setUnit={value => { setUnit(value); setPage(0) }} setTeam={value => { setTeam(value); setPage(0) }} />
          </div>
          <div className="risk-metrics" aria-live="polite">
            {Object.entries(metrics).map(([key, label]) => <div key={key} className="risk-panel risk-metric">
              <strong>{counts[key] === null ? '—' : number.format(counts[key])}</strong><span>{label}</span>
              {key === 'pregnancy' && files.some(file => file.hasPregnancy) && <small>{activePregnancy} com gestação ativa indicada</small>}
              {key === 'women' && unknownAge > 0 && <small>{unknownAge} registro(s) sem idade identificada</small>}
            </div>)}
          </div>
        </section>
        <section className="risk-panel" aria-labelledby="table-title">
          <div className="risk-heading"><div><h2 id="table-title">Planilha consolidada</h2>
            <p className="risk-muted">{number.format(sorted.length)} linhas no recorte{review ? ' · ' + number.format(review) + ' linhas para revisar, fora das contagens' : ''}.</p>
          </div><button className="risk-button risk-primary" onClick={exportFile} disabled={!sorted.length || busy}><Download size={17} /> Exportar Excel</button></div>
          <dl className="risk-meta">
            <div><dt>UBS</dt><dd>{scope.unit}</dd></div><div><dt>Equipe</dt><dd>{scope.team}</dd></div>
            <div><dt>Última exportação</dt><dd>{exported || 'Aguardando exportação'}</dd></div>
          </dl>
          <details className="risk-column-settings">
            <summary>Configurar colunas</summary>
            <p className="risk-muted">Arraste para reordenar, use as setas para mover ou a lixeira para ocultar.</p>
            <button type="button" className="risk-button" onClick={() => { setVisible(defaultColumns); setSort({ key: 'name', direction: 1 }); setPage(0) }}>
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
          </details>
          <div className="risk-table" tabIndex="0" role="region" aria-label="Prévia da planilha">
            <table><thead><tr>{visible.map(key => {
              const SortIcon = sort.key !== key ? ArrowUpDown : sort.direction === 1 ? ArrowUp : ArrowDown
              return <th key={key} scope="col" aria-sort={sort.key === key ? (sort.direction === 1 ? 'ascending' : 'descending') : undefined}>
                <button onClick={() => { setSort({ key, direction: sort.key === key ? -sort.direction : 1 }); setPage(0) }}>{columns[key]} <SortIcon size={14} /></button>
              </th>
            })}</tr></thead>
            <tbody>{sorted.length ? sorted.slice(current * pageSize, (current + 1) * pageSize).map((row, index) =>
              <tr key={index}>{visible.map(key => <td key={key} data-yes={row[key] === true || undefined}>{display(row, key) || '—'}</td>)}</tr>
            ) : <tr><td colSpan={visible.length}>{files.length ? 'Nenhum registro no recorte selecionado.' : 'Importe uma planilha para preencher a prévia.'}</td></tr>}</tbody></table>
          </div>
          {pages > 1 && <div className="risk-actions">
            <button className="risk-button" disabled={!current} onClick={() => setPage(current - 1)}>Anterior</button>
            <span>Página {current + 1} de {pages}</span>
            <button className="risk-button" disabled={current + 1 === pages} onClick={() => setPage(current + 1)}>Próxima</button>
          </div>}
        </section>
      </div>
    </main>
  </>
}
