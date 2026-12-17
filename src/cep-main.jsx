import {useState,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {ArrowLeft,Upload,FileSpreadsheet,ShieldCheck,Copy,Download,Search,Table2} from 'lucide-react'
import {Brand} from './dashboard'
import {parse,lookup,download} from './cep'
import './styles.css'
import './risk.css'

function App(){
  const [source,setSource]=useState(null)
  const [input,setInput]=useState('')
  const [results,setResults]=useState({})
  const [busy,setBusy]=useState('')
  const [notice,setNotice]=useState('')
  const stop=useRef(false)
  const rows=source?.rows.map(r=>({...r,...(results[r.cep]??{status:r.cep?'A consultar':r.original?'CEP inválido':'Sem CEP'})}))??[]
  const pending=[...new Set(rows.filter(r=>['A consultar','Falha na consulta'].includes(r.status)).map(r=>r.cep))]
  const found=rows.filter(r=>r.type).length
  async function load(file){
    if(busy)return
    setNotice('')
    setSource(null)
    setResults({})
    setBusy('Lendo dados…')
    try{
      if(file&&!/\.xlsx$/i.test(file.name)) throw Error('Selecione um arquivo XLSX.')
      const data=parse(file?await file.arrayBuffer():input,!file)
      setSource({...data,label:file?file.name+' · '+data.name:'Lista colada'})
      setInput('')
    }catch(e){setNotice(e.message.startsWith('Nenhuma')||e.message.startsWith('Inclua')?e.message:'Confira o arquivo e selecione uma planilha XLSX válida.')}
    finally{setBusy('')}
  }
  async function search(){
    stop.current=false
    setNotice('')
    setBusy('Consultando')
    for(const cep of pending){
      if(stop.current)break
      const answer=await lookup(cep)
      setResults(old=>({...old,[cep]:answer}))
      if(answer.status==='Falha na consulta' && ++failures>=3){
        setNotice('Consultas pausadas após três falhas. Confira a conexão e tente novamente.')
        break
      }
      if(answer.status!=='Falha na consulta') failures=0
      await new Promise(resolve=>setTimeout(resolve,200))
    }
    setBusy('')
  }
  let failures=0
  async function copy(){
    try{
      await navigator.clipboard.writeText(rows.map(r=>[r.type,r.street].join('\t')).join('\r\n'))
      setNotice('Duas colunas copiadas. Cole na primeira linha de dados, sem o cabeçalho.')
    }catch{setNotice('O navegador bloqueou a cópia. Permita o acesso à área de transferência ou exporte o Excel.')}
  }
  async function save(){
    setBusy('Exportando…')
    try{await download(source,rows)}catch{setNotice('Falha ao exportar. Use Copiar colunas para transferir os resultados.')}
    finally{setBusy('')}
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
    <main className="risk-tool">
      <section className="hero risk-hero text-white"><div className="shell">
        <p className="text-sm font-semibold text-blue-100">Sistemas Internos · Endereços</p>
        <h1 className="risk-title font-bold tracking-tight">Planilha - CEP</h1>
        <p className="risk-intro max-w-2xl text-blue-100">Consulte os CEPs de uma planilha ou lista e copie o tipo e o nome do logradouro para o Excel.</p>
      </div></section>
      <div className="shell risk-stack">
        <section className="risk-panel risk-import-panel">
          <div className="risk-heading"><h2><Upload size={20}/> Importar dados</h2>
          {source&&<button className="risk-button" disabled={!!busy} onClick={()=>{setSource(null);setResults({});setNotice('')}}>Limpar dados</button>}</div>
          {source?<div className="flex items-center gap-2 text-sm font-semibold text-blue-950 break-all"><FileSpreadsheet size={20}/>{source.label}</div>:
          <div className="grid gap-4 md:grid-cols-2">
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/60 p-6 text-center text-sm text-blue-900 hover:bg-blue-50 focus-within:ring-2"
              onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(e.dataTransfer.files.length)load(e.dataTransfer.files[0])}}>
              <FileSpreadsheet size={30}/><strong>Selecionar planilha</strong>
              <span>Ou arraste um arquivo XLSX com a coluna CEP</span>
              <input type="file" className="sr-only" accept=".xlsx" disabled={!!busy} onChange={e=>{const f=e.target.files[0];e.target.value='';if(f)load(f)}}/>
            </label>
            <div className="grid gap-2">
              <label htmlFor="list" className="text-sm font-bold text-blue-950">Colar CEPs</label>
              <textarea className="rounded-lg border border-slate-300 p-3 text-sm" id="list" rows={3} placeholder="Um CEP por linha, com ou sem hífen" value={input} onChange={e=>setInput(e.target.value)}/>
              <button className="risk-button justify-self-end" disabled={!!busy||!input.trim()} onClick={()=>load()}>Ver prévia</button>
            </div>
          </div>}
          <p className="risk-local"><ShieldCheck size={16}/>O arquivo fica nesta aba. Ao consultar, apenas os CEPs são enviados ao ViaCEP.</p>
        </section>
        {notice&&<p role="status" className="rounded-lg bg-blue-100 p-3 text-sm text-blue-950">{notice}</p>}
        {source&&<section className="risk-panel">
          <div className="risk-heading">
            <div><h2><Table2 size={20}/> Prévia</h2>
              <p className="risk-muted">{rows.length} linhas · {found} com logradouro · {pending.length} CEPs a consultar</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {busy==='Consultando'?<button className="risk-button" onClick={()=>stop.current=true}>Pausar consulta</button>:
              pending.length>0&&<button className="risk-button risk-primary" disabled={!!busy} onClick={search}><Search size={16}/>Consultar CEPs</button>}
              <button className="risk-button" disabled={!!busy||!rows.some(r=>r.street)} onClick={copy}><Copy size={16}/>Copiar colunas</button>
              <button className="risk-button risk-primary" disabled={!!busy||!rows.some(r=>r.street)} onClick={save}><Download size={16}/>Exportar Excel</button>
            </div>
          </div>
          <p className="risk-muted mb-3">A cópia mantém a ordem e deixa em branco os resultados ausentes. No Excel, apenas campos vazios ou marcados com “A PREENCHER” são preenchidos.</p>
          <div className="max-h-[55vh] overflow-auto rounded-lg border border-slate-200">
            <table className="w-full whitespace-nowrap text-left text-sm text-slate-700">
              <thead className="sticky top-0 bg-blue-50 text-blue-950"><tr>{['Linha','CEP','Tipo de Logradouro','Rua','Situação'].map(t=><th className="p-3" key={t}>{t}</th>)}</tr></thead>
              <tbody>{rows.map(r=><tr key={r.line} className="border-t border-slate-100 even:bg-slate-50">
                <td className="p-3">{r.line}</td><td className="p-3">{r.cep.replace(/(\d{5})(\d{3})/,'$1-$2')||r.original||'—'}</td>
                <td className="p-3">{r.type}</td><td className="p-3">{r.street}</td>
                <td className={'p-3 font-medium '+(r.type?'text-emerald-700':r.status==='A consultar'?'text-slate-500':'text-amber-800')}>{r.status}</td>
              </tr>)}</tbody>
            </table>
          </div>
        </section>}
        {busy&&<p role="status">{busy}</p>}
      </div>
    </main>
  </>
}
createRoot(document.getElementById('root')).render(<App/>)
