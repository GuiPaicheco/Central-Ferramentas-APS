import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowLeft, ArrowUpRight, Copy } from 'lucide-react'
import { Brand } from '../dashboard'
import codigo from './importador_planilha_sigss.js?raw'
import '../styles.css'

const fonte = 'https://github.com/GuiPaicheco/EstoqueDeVacina/blob/dce5b6e3590bc2adb9876ea4168dfa3d3e1e0776/importador_planilha_sigss.js'

function Importador() {
  const [status, setStatus] = useState('')

  async function copiarCodigo() {
    try {
      await navigator.clipboard.writeText(codigo)
      setStatus('copiado')
    } catch {
      setStatus('manual')
    }
  }

  const copiaManual = status === 'manual'

  return (
    <>
      <header className="border-b border-slate-200 bg-white">
        <div className="shell flex flex-wrap items-center justify-between gap-4 py-3">
          <Brand />
          <a className="inline-flex items-center gap-2 text-sm font-semibold text-blue-950 hover:underline" href="/#catalogo">
            <ArrowLeft size={16} aria-hidden="true" /> Voltar ao catálogo
          </a>
        </div>
      </header>
      <main className="shell py-10 md:py-16">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-blue-950 sm:text-4xl">Importador de Estoque de Vacinas</h1>
          <p className="mt-3 leading-relaxed text-slate-600">Lance o estoque inicial de imunobiológicos no SIGSS a partir da planilha da Rede de Frio de Betim.</p>
          <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5 sm:p-7" aria-labelledby="como-usar">
            <h2 id="como-usar" className="text-xl font-bold text-blue-950">Como usar</h2>
            <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-slate-700">
              <li>Clique em <strong>Copiar código</strong>. Abra o SIGSS, entre com sua conta e vá até <strong>Acerto de Estoque</strong>, na tela de consulta.</li>
              <li>Na guia do SIGSS, pressione <kbd className="rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5">F12</kbd>, abra o <strong>Console</strong>, cole o código e pressione <strong>Enter</strong>.</li>
              <li>No importador, selecione a planilha <strong>.xlsx</strong> e confira o arquivo e a unidade antes de clicar em <strong>Preencher</strong>. Esse botão grava os lotes validados no SIGSS.</li>
              <li>Confira o resultado por lote e exporte a auditoria em <strong>XLSX</strong> ou <strong>TXT</strong>.</li>
            </ol>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={copiarCodigo} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-blue-950 px-4 text-sm font-semibold text-white hover:bg-blue-800">
                <Copy size={16} aria-hidden="true" /> Copiar código
              </button>
              <a href="http://sigss.betim.mg.gov.br/sigss/" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-blue-950 hover:bg-slate-50">
                Abrir SIGSS <ArrowUpRight size={16} aria-hidden="true" /><span className="sr-only"> (abre em nova aba)</span>
              </a>
            </div>
            <p role="status" className="mt-2 min-h-5 text-sm text-slate-700">
              {copiaManual ? 'Selecione e copie o código no campo abaixo.' : status === 'copiado' && 'Código copiado.'}
            </p>
            {copiaManual && (
              <label className="mt-2 block text-sm font-semibold text-blue-950">
                Código do importador
                <textarea className="mt-2 block w-full rounded-lg border border-slate-300 p-3 font-mono text-xs" rows={6} readOnly value={codigo} onFocus={(event) => event.currentTarget.select()} />
              </label>
            )}
          </section>
          <a href={fonte} className="mt-4 inline-block text-sm font-semibold text-blue-800 underline underline-offset-4">Ver código-fonte no GitHub</a>
        </div>
      </main>
    </>
  )
}

createRoot(document.getElementById('root')).render(<Importador />)
