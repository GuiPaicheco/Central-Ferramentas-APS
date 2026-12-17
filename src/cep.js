import * as X from 'xlsx'
import JSZip from 'jszip'

const key = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,' ')
  .trim().replace(/ +/g,' ')
const empty = v => ['', 'A PREENCHER'].includes(key(v))
export function parse(data, pasted=false) {
  const book = pasted ? null : X.read(data)
  for (const name of book?.SheetNames ?? ['CEPs']) {
    const sheet = book?.Sheets[name]
    const grid = pasted ? data.replace(/\r/g,'').replace(/\n$/,'').split('\n').map(s=>s.split('\t'))
      : X.utils.sheet_to_json(sheet,{header:1,range:0,blankrows:true})
    const header = grid.findIndex(row=>row.some(v=>/^(CEP|CODIGO POSTAL|CEP RESIDENCIAL)$/.test(key(v))))
    if(header<0 && !pasted) continue
    if(header<0 && grid.some(r=>r.length>1)) throw Error('Inclua o cabeçalho CEP ou cole uma única coluna.')
    const titles = grid[header] ?? ['CEP']
    const col = titles.findIndex(v=>/^(CEP|CODIGO POSTAL|CEP RESIDENCIAL)$/.test(key(v)))
    let end=grid.length
    while(end>header+1 && !grid[end-1].some(v=>String(v??'').trim())) end--
    const body=grid.slice(header+1,end)
    if(!body.length) continue
    let next=Math.max(titles.length,...body.slice(0,10000).map(r=>r.length),sheet?.['!ref']?X.utils.decode_range(sheet['!ref']).e.c+1:0)
    const targets=[['TIPO DE LOGRADOURO CEP','TIPO LOGRADOURO CEP','TIPO DE LOGRADOURO','TIPO LOGRADOURO'],['LOGRADOURO CEP','RUA CEP','RUA','LOGRADOURO']].map(names=>{
      for(const label of names){
        const i=titles.findIndex(v=>key(v)===label)
        if(i>=0 && body.some(r=>empty(r[i]))) return i
      }
      return next++
    })
    const rows=body.map((r,i)=>{
      const original=String(r[col]??'').trim()
      const digits=original.replace(/[.\s-]/g,'')
      const cep=/^\d{7,8}$/.test(digits)?digits.padStart(8,'0'):''
      return {line:i+header+2,original,cep,write:targets.map(t=>empty(r[t]))}
    })
    return {rows,targets,name,header,titles,data:book?data:null}
  }
  throw Error('Nenhuma coluna CEP com dados foi encontrada.')
}

export function splitStreet(value){
  const street=value?.trim().replace(/\s+/g,' ')
  if(!street) return {status:'Sem logradouro'}
  const match=street.match(/^(Via Expressa|Estrada Municipal|Rodovia Estadual|Rodovia Federal|Rua|Avenida|Alameda|Praça|Travessa|Beco|Rodovia|Estrada|Largo|Viela|Via|Acesso|Servidão|Passagem|Quadra|Conjunto|Parque|Jardim|Vila|Distrito|Setor|Área|Campo|Caminho|Escadaria|Rotatória|Ruela|Ladeira|Passarela|Viaduto|Marginal|Pátio|Aeroporto|Esplanada|Residencial|Loteamento|Condomínio|Fazenda|Chácara|Sítio|Ponte|Boulevard|Calçada|Corredor|Trevo|Túnel|Rampa|Ramal|Bulevar|Anel Rodoviário) (.+)$/i)
  return match?{type:match[1],street:match[2],status:'Encontrado'}:{status:'Revisar tipo',street}
}
export async function lookup(cep){
  try{
    const res=await fetch('https://viacep.com.br/ws/'+cep+'/json/',{signal:AbortSignal.timeout(10000),referrerPolicy:'no-referrer'})
    if(!res.ok) throw Error()
    const item=await res.json()
    return item.erro?{status:'Não encontrado'}:splitStreet(item.logradouro)
  }catch{return {status:'Falha na consulta'}}
}

const labels=['Tipo de Logradouro','Rua']
export async function download(source,rows){
  if(!source.data){
    const book=X.utils.book_new()
    const tab=X.utils.aoa_to_sheet([['CEP',...labels],...rows.map(r=>[r.cep||r.original,r.type||'',r.street||''])])
    tab['!cols']=[{wch:16},{wch:25},{wch:50}]
    X.utils.book_append_sheet(book,tab,'CEPs')
    return X.writeFile(book,'Planilha - CEP.xlsx')
  }
  const zip=await JSZip.loadAsync(source.data)
  const xml=async path=>new DOMParser().parseFromString(await zip.file(path).async('string'),'application/xml')
  const workbook=await xml('xl/workbook.xml')
  const id=Array.from(workbook.getElementsByTagNameNS('*','sheet')).find(s=>s.getAttribute('name')===source.name).getAttribute('r:id')
  const links=await xml('xl/_rels/workbook.xml.rels')
  const path=new URL(links.querySelector('[Id="'+id+'"]').getAttribute('Target'),'https://local/xl/').pathname.slice(1)
  const doc=await xml(path)
  const nodes=new Map(Array.from(doc.getElementsByTagNameNS('*','row'),r=>[Number(r.getAttribute('r')),r]))
  const create=tag=>doc.createElementNS(doc.documentElement.namespaceURI,tag)
  function set(line,col,value){
    if(!value) return
    const row=nodes.get(line)
    const ref=X.utils.encode_col(col)+line
    let cell=row.querySelector('[r="'+ref+'"]')
    if(cell?.querySelector('f')) return
    if(!cell){
      cell=create('c')
      cell.setAttribute('r',ref)
      row.insertBefore(cell,Array.from(row.children).find(c=>c.localName!=='c'||X.utils.decode_cell(c.getAttribute('r')).c>col)??null)
    }
    cell.setAttribute('t','inlineStr')
    const inline=create('is'), t=create('t')
    t.textContent=value
    inline.append(t)
    cell.replaceChildren(inline)
  }
  source.targets.forEach((col,i)=>{
    if(!source.titles[col]) set(source.header+1,col,labels[i])
    for(const r of rows) if(r.write[i]) set(r.line,col,i?r.street:r.type)
  })
  const dim=doc.querySelector('dimension')
  if(dim){
    const range=X.utils.decode_range(dim.getAttribute('ref'))
    range.e.c=Math.max(range.e.c,...source.targets)
    dim.setAttribute('ref',X.utils.encode_range(range))
  }
  zip.file(path,new XMLSerializer().serializeToString(doc))
  const a=document.createElement('a')
  a.href=URL.createObjectURL(await zip.generateAsync({type:'blob',compression:'DEFLATE'}))
  a.download='Planilha - CEP.xlsx'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
