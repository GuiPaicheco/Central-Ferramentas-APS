import { useState } from 'react'

export const chartTypes = [
  ['lines', 'Linhas com marcadores'],
  ['ribbon', 'Série temporal com banda de incerteza'],
  ['stacked', 'Barras empilhadas'],
  ['stacked100', 'Barras 100% empilhadas'],
  ['treemap', 'Mapa de árvore (treemap)'],
  ['vertical', 'Barras verticais'],
  ['bars', 'Barras horizontais'],
  ['dots', 'Gráfico de pontos (dot plot)'],
  ['slope', 'Linhas de inclinação (slope chart)'],
  ['funnel', 'Funil (funnel chart)'],
]
const colors = ['#2152b2', '#047857', '#8b3c96', '#9a4e06', '#0e7490', '#b42352', '#465569', '#6346b6']
const percentage = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 })
const pct = value => value === null ? '—' : percentage.format(value)
const shortDate = value => value.split('-').reverse().join('/')
const axisMax = values => Math.max(1, Math.ceil(Math.max(0, ...values) * 2) / 2)
const width = 680
const chartTop = 15
const chartBottom = 190
const left = 68
const right = 645
const getY = (value, max) => chartBottom - (chartBottom - chartTop) * value / max

function Plot({ max, children, ticks, label }) {
  return <svg className="risk-plot" viewBox={`0 0 ${width} 225`} role="img" aria-label={label}>
    {[0, .25, .5, .75, 1].map(step => {
      const y = getY(step, 1)
      return <g key={step}>
        <line x1={left} x2={right} y1={y} y2={y} stroke="#cbd5e1" />
        <text x={left - 7} y={y + 4} textAnchor="end">{pct(step * max)}</text>
      </g>
    })}
    {children}
    {ticks.map(([x, text]) => <text key={x} x={x} y="212" textAnchor="middle">{text}</text>)}
  </svg>
}

function CurrentPlot({ items, type }) {
  const max = axisMax(items.map(item => item.share))
  const step = (right - left) / items.length
  const points = items.map((item, index) => ({
    ...item, x: left + (index + .5) * step, y: getY(item.share, max),
  }))
  return <Plot max={max} label="Percentuais por indicador" ticks={points.map(({ x }, i) => [x, String(i + 1)])}>
    {type === 'lines' && <polyline fill="none" stroke="#2152b2" strokeWidth="3"
      points={points.map(({ x, y }) => `${x},${y}`).join(' ')} />}
    {points.map(({ key, label, share, x, y }, i) => type === 'vertical'
      ? <rect key={key} x={x - Math.min(step / 3, 28)} y={y} width={Math.min(step * 2 / 3, 56)}
        height={chartBottom - y} fill={colors[i % colors.length]}><title>{label} · {pct(share)}</title></rect>
      : <circle key={key} cx={x} cy={y} r="5" fill={colors[i % colors.length]}><title>{label} · {pct(share)}</title></circle>)}
  </Plot>
}

function Treemap({ items, horizontal = true }) {
  if (!items.length) return <p className="risk-muted">Todos os indicadores do recorte estão zerados.</p>
  if (items.length === 1) {
    const item = items[0]
    return <div className="risk-treemap-tile" style={{ background: item.color }} title={`${item.label} · ${pct(item.share)}`}>
      {item.label}<br />{pct(item.share)}
    </div>
  }
  const total = items.reduce((sum, item) => sum + item.share, 0)
  let index = 1
  let subtotal = items[0].share
  while (index < items.length - 1 && subtotal + items[index].share / 2 < total / 2) {
    subtotal += items[index].share
    index++
  }
  return <div className="risk-treemap-split" style={{ flexDirection: horizontal ? 'row' : 'column' }}>
    {[items.slice(0, index), items.slice(index)].map((group, i) =>
      <div className="risk-treemap-branch" key={i} style={{ flexGrow: i ? total - subtotal : subtotal }}>
        <Treemap items={group} horizontal={!horizontal} />
      </div>)}
  </div>
}

function RankedPlot({ items, type }) {
  const stacked = type === 'stacked' || type === 'stacked100'
  const sorted = type === 'funnel' ? [...items].sort((a, b) => b.share - a.share) : items
  const max = type === 'stacked100' ? 1 : axisMax(items.map(item => item.share))
  return <>
    <ul className="risk-chart-bars">
      {sorted.map(item => <li key={item.key}>
        <span className="risk-chart-label">{item.label}</span>
        <span className="risk-chart-count" title={item.detail}>{pct(item.share)}</span>
        {type === 'stacked100' && item.share > 1
          ? <small className="risk-chart-track-note">Acima de 100% da base</small>
          : <span className="risk-chart-track" data-chart={type} aria-hidden="true"
              style={{ '--share': `${100 * item.share / max}%`, '--rest': `${100 * (1 - item.share) / max}%` }}>
              <span />
              {stacked && item.share <= 1 && <span className="risk-chart-remainder" />}
            </span>}
      </li>)}
    </ul>
    <div className="risk-chart-scale" aria-hidden="true"><span>0%</span><span>{pct(max / 2)}</span><span>{pct(max)}</span></div>
  </>
}

function Legend({ items }) {
  return <ul className="risk-chart-legend">
    {items.map((item, i) => <li key={item.key} title={item.detail}>
      <i aria-hidden="true" style={{ background: item.color }} />
      {i + 1}. {item.label} <strong>{pct(item.share)}</strong>
    </li>)}
  </ul>
}

function Ribbon({ snapshots, indicator }) {
  const series = snapshots.flatMap(s => s.items[indicator] ? [{ ...s.items[indicator], date: s.date, range: s.ranges[indicator] }] : [])
  if (series.length < 2) return <p className="risk-muted">Registre o indicador em pelo menos duas datas para exibir a série.</p>
  const dates = series.map(item => Date.parse(item.date))
  const max = axisMax(series.flatMap(item => item.range ? [item.share, item.range[1]] : [item.share]))
  const points = series.map((item, i) => ({ ...item, x: left + (right - left) * (dates[i] - dates[0]) / (dates.at(-1) - dates[0]) }))
  const bands = points.slice(1).flatMap((point, i) => point.range && points[i].range ? [[points[i], point]] : [])
  const ticks = points.filter((_, i) => i === 0 || i === points.length - 1 || (points.length <= 5))
  return <>
    <Plot max={max} label="Série temporal do indicador selecionado" ticks={ticks.map(p => [p.x, shortDate(p.date)])}>
      {bands.map(([a, b]) => <polygon key={a.date} fill="#2152b2" fillOpacity=".22"
        points={[[a.x, a.range[1]], [b.x, b.range[1]], [b.x, b.range[0]], [a.x, a.range[0]]]
          .map(([x, y]) => `${x},${getY(y, max)}`).join(' ')} />)}
      <polyline fill="none" stroke="#2152b2" strokeWidth="3"
        points={points.map(p => `${p.x},${getY(p.share, max)}`).join(' ')} />
      {points.map(p => <g key={p.date}>
        {p.range && <line x1={p.x} x2={p.x} y1={getY(p.range[0], max)} y2={getY(p.range[1], max)} stroke="#2152b2" strokeWidth="4" opacity=".5" />}
        <circle cx={p.x} cy={getY(p.share, max)} r="5" fill="#2152b2"><title>{shortDate(p.date)} · {pct(p.share)}</title></circle>
      </g>)}
    </Plot>
    {!bands.length && <p className="risk-muted">Informe limites em duas datas consecutivas para visualizar a banda.</p>}
    <ul className="risk-chart-legend">{points.map(p => <li key={p.date}>
      {shortDate(p.date)} · <strong>{pct(p.share)}</strong>{p.range && ` · ${pct(p.range[0])} a ${pct(p.range[1])}`}
    </li>)}</ul>
  </>
}

function Slope({ snapshots, items, exportType }) {
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  if (snapshots.length < 2) return <p className="risk-muted">Registre o recorte em duas datas para comparar os percentuais.</p>
  const start = snapshots.find(s => s.date === startDate) ?? snapshots[0]
  const end = snapshots.find(s => s.date === endDate) ?? snapshots.at(-1)
  const comparison = items.filter(item => start.items[item.key] && end.items[item.key]).map(item => ({
    ...item, start: start.items[item.key].share, end: end.items[item.key].share,
  }))
  const max = axisMax(comparison.flatMap(item => [item.start, item.end]))
  const x1 = left + 30
  const x2 = right - 30
  return <>
    {!exportType && <div className="risk-fields risk-chart-fields">
      {[['Início', start, setStartDate], ['Fim', end, setEndDate]].map(([label, snapshot, set]) =>
        <label key={label}>{label}<select value={snapshot.date} onChange={event => set(event.target.value)}>
          {snapshots.map(s => <option key={s.date} value={s.date}>{shortDate(s.date)}</option>)}
        </select></label>)}
    </div>}
    {start.date >= end.date || !comparison.length
      ? <p className="risk-muted">{start.date >= end.date ? 'Selecione uma data final posterior à inicial.' : 'As datas não têm indicadores em comum.'}</p>
      : <>
        <Plot max={max} label="Comparação entre duas datas" ticks={[[x1, shortDate(start.date)], [x2, shortDate(end.date)]]}>
          {comparison.map(item => <g key={item.key} stroke={item.color} fill={item.color}>
            <line x1={x1} x2={x2} y1={getY(item.start, max)} y2={getY(item.end, max)} strokeWidth="2" />
            <circle cx={x1} cy={getY(item.start, max)} r="4" />
            <circle cx={x2} cy={getY(item.end, max)} r="4" />
            <title>{item.label} · {pct(item.start)} → {pct(item.end)}</title>
          </g>)}
        </Plot>
        <ul className="risk-chart-legend">{comparison.map(item => <li key={item.key}><i aria-hidden="true" style={{ background: item.color }} />
          {item.label} · <strong>{pct(item.start)} → {pct(item.end)}</strong>
        </li>)}</ul>
      </>}
  </>
}

export default function IndicatorChart({ metrics, counts, total, detail, scopeKey, today, history, setHistory, exportType }) {
  const [selectedType, setType] = useState('bars')
  const type = exportType ?? selectedType
  const [indicator, setIndicator] = useState('')
  const [lower, setLower] = useState('')
  const [upper, setUpper] = useState('')
  const [feedback, setFeedback] = useState(null)
  const items = metrics.map(([key, label], i) => ({
    key, label, color: colors[i % colors.length], share: total ? counts[key] / total : null, detail: detail(key),
  }))
  const snapshots = history.filter(s => s.scopeKey === scopeKey).sort((a, b) => a.date.localeCompare(b.date))
  const seriesOptions = [...new Map([...items, ...snapshots.flatMap(s => Object.values(s.items))]
    .map(item => [item.key, item])).values()]
  const selected = seriesOptions.some(item => item.key === indicator) ? indicator : seriesOptions[0]?.key
  const historical = type === 'ribbon' || type === 'slope'
  const hasRange = type === 'ribbon' && (lower !== '' || upper !== '')
  const selectedValue = items.find(item => item.key === selected)?.share
  const range = [Number(lower) / 100, Number(upper) / 100]
  const validRange = !hasRange || (lower !== '' && upper !== '' && Number.isFinite(range[0]) &&
    Number.isFinite(range[1]) && range[0] >= 0 && selectedValue != null && range[0] <= selectedValue && range[1] >= selectedValue)
  function saveSnapshot(event) {
    event.preventDefault()
    const date = new FormData(event.currentTarget).get('referenceDate')
    if (typeof date !== 'string' || !validRange || !date || !total) return
    setHistory(previous => {
      const old = previous.find(s => s.date === date && s.scopeKey === scopeKey)
      const ranges = Object.fromEntries(Object.entries(old?.ranges ?? {}).filter(([key]) =>
        old.items[key]?.share === items.find(item => item.key === key)?.share))
      if (hasRange) ranges[selected] = range
      return [...previous.filter(s => s !== old), {
        date, scopeKey, ranges, items: Object.fromEntries(items.map(item => [item.key, item])),
      }]
    })
    setFeedback({ scopeKey, text: `Recorte de ${shortDate(date)} registrado nesta sessão.` })
  }
  return <figure id={exportType ? undefined : 'risk-indicator-chart'} className="risk-chart" aria-labelledby={exportType ? undefined : 'risk-chart-title'}
    data-export-title={chartTypes.find(([key]) => key === type)?.[1]}>
    {!exportType && <figcaption id="risk-chart-title">Comparação dos indicadores</figcaption>}
    {!exportType && <label className="risk-chart-control">Tipo de gráfico
      <select value={type} onChange={event => { setType(event.target.value); setFeedback(null) }}>
        {chartTypes.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </label>}
    {historical && <>
      {!exportType && <><p className="risk-muted">Registre o recorte de cada data usando os mesmos filtros. As datas ficam disponíveis nesta sessão.</p>
      <form className="risk-chart-snapshot" onSubmit={saveSnapshot}>
        <div className="risk-fields risk-chart-fields">
          <label>Data de referência<input type="date" name="referenceDate" defaultValue={today} required /></label>
          {type === 'ribbon' && <>
            <label>Indicador<select value={selected ?? ''} onChange={event => { setIndicator(event.target.value); setLower(''); setUpper('') }}>
              {seriesOptions.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}
            </select></label>
            <label>Limite inferior (%)<input type="number" min="0" step="any" value={lower} onChange={event => setLower(event.target.value)} /></label>
            <label>Limite superior (%)<input type="number" min="0" step="any" value={upper} onChange={event => setUpper(event.target.value)} /></label>
          </>}
        </div>
        {type === 'ribbon' && <p className="risk-muted">Os limites são opcionais e devem abranger o percentual observado do indicador.</p>}
        {!validRange && <p className="risk-muted">Preencha os dois limites e confira se o percentual atual está entre eles.</p>}
        <button className="risk-button" type="submit" disabled={!total || !validRange}>Registrar recorte da data</button>
        {feedback?.scopeKey === scopeKey && <p className="risk-muted" role="status">{feedback.text}</p>}
        {snapshots.length > 0 && <div className="risk-chart-dates">
          {snapshots.map(snapshot => <button key={snapshot.date} type="button" className="risk-button"
            aria-label={`Remover recorte de ${shortDate(snapshot.date)}`}
            onClick={() => { setHistory(previous => previous.filter(s => s !== snapshot)); setFeedback(null) }}>
            {shortDate(snapshot.date)} ×
          </button>)}
        </div>}
      </form></>}
      {type === 'ribbon' ? <Ribbon snapshots={snapshots} indicator={selected} /> : <Slope snapshots={snapshots} items={seriesOptions} exportType={exportType} />}
    </>}
    {!historical && (!total ? <p className="risk-muted">O recorte atual está sem uma base para calcular percentuais.</p> : <>
      {(type === 'vertical' || type === 'lines') && <>
        {type === 'lines' && <p className="risk-muted">Os pontos seguem a ordem dos indicadores.</p>}
        <CurrentPlot items={items} type={type} /><Legend items={items} />
      </>}
      {type === 'treemap' && <>
        <p className="risk-muted">A área dos blocos é relativa à soma dos indicadores. Os rótulos mostram os percentuais sobre a base do recorte.</p>
        <div className="risk-treemap"><Treemap items={items.filter(item => item.share > 0).sort((a, b) => b.share - a.share)} /></div>
        <Legend items={items} />
      </>}
      {['bars', 'dots', 'stacked', 'stacked100', 'funnel'].includes(type) && <>
        {type.startsWith('stacked') && <p className="risk-muted">Cada barra representa um indicador. Azul mostra o percentual e cinza, o restante da base.</p>}
        {type === 'funnel' && <p className="risk-muted">Os indicadores aparecem do maior para o menor percentual, sem etapas de conversão.</p>}
        <RankedPlot items={items} type={type} />
      </>}
    </>)}
  </figure>
}
