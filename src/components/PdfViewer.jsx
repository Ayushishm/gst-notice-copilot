import { useEffect, useRef, useState } from 'react'
import { FileText, Minus, Plus, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react'
import { loadPdfDocument } from '../utils/pdf'

export default function PdfViewer({ notice }) {
  const canvasRef = useRef(null)
  const [pdfDoc, setPdfDoc] = useState(null)
  const [pageNum, setPageNum] = useState(1)
  const [numPages, setNumPages] = useState(3)
  const [scale, setScale] = useState(1.05)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    let active = true
    setPageNum(1)
    setLoadError(false)

    if (!notice?.pdf_url) {
      setPdfDoc(null)
      setNumPages(1)
      return
    }

    loadPdfDocument(notice.pdf_url)
      .then((doc) => {
        if (!active) return
        setPdfDoc(doc)
        setNumPages(doc.numPages)
      })
      .catch(() => {
        if (!active) return
        setLoadError(true)
        setPdfDoc(null)
      })

    return () => {
      active = false
    }
  }, [notice?.pdf_url])

  useEffect(() => {
    let cancelled = false
    async function renderPage() {
      if (!pdfDoc || !canvasRef.current) return
      const page = await pdfDoc.getPage(pageNum)
      if (cancelled) return

      const viewport = page.getViewport({ scale })
      const canvas = canvasRef.current
      const context = canvas.getContext('2d')
      const dpr = window.devicePixelRatio || 1

      canvas.width = Math.floor(viewport.width * dpr)
      canvas.height = Math.floor(viewport.height * dpr)
      canvas.style.width = `${Math.floor(viewport.width)}px`
      canvas.style.height = `${Math.floor(viewport.height)}px`

      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      await page.render({ canvasContext: context, viewport }).promise
    }
    renderPage()
    return () => {
      cancelled = true
    }
  }, [pdfDoc, pageNum, scale])

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
      {/* PDF Viewer Toolbar */}
      <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between bg-white">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center w-5 h-5 rounded bg-red-50 text-red-600 shrink-0">
            <FileText className="w-3.5 h-3.5" />
          </span>
          <span className="text-[12.5px] font-medium text-slate-700 truncate">
            {notice.pdf_filename}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {pdfDoc && numPages > 1 && (
            <div className="flex items-center gap-1 mr-1">
              <button
                type="button"
                onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                disabled={pageNum <= 1}
                className="w-6 h-6 rounded border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                aria-label="Previous page"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
                disabled={pageNum >= numPages}
                className="w-6 h-6 rounded border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                aria-label="Next page"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <span className="text-[12px] text-slate-500 mr-1">
            Page {pageNum} of {numPages}
          </span>

          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.75, Number((s - 0.1).toFixed(2))))}
            className="w-6 h-6 rounded border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
            aria-label="Zoom out"
          >
            <Minus className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(1.6, Number((s + 0.1).toFixed(2))))}
            className="w-6 h-6 rounded border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
            aria-label="Zoom in"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Document Viewport */}
      <div className="bg-[#EEF2F6] p-5 overflow-auto flex justify-center min-h-[580px]">
        {pdfDoc && !loadError ? (
          <div className="bg-white shadow-sm border border-slate-200/80 rounded-sm overflow-hidden self-start">
            <canvas ref={canvasRef} className="block" />
          </div>
        ) : (
          /* Crisp synthetic document preview for notices without an attached binary PDF */
          <div
            className="bg-white shadow-sm border border-slate-200 rounded-sm w-full max-w-[540px] p-8 text-slate-800 self-start"
            style={{ transform: `scale(${Math.min(1.15, Math.max(0.85, scale))})`, transformOrigin: 'top center' }}
          >
            <div className="text-center space-y-1">
              <div className="text-[13px] font-bold tracking-wide text-slate-900">
                FORM GST {notice.form}
              </div>
              <div className="text-[11px] text-slate-500">[{notice.section} · {notice.section_desc}]</div>
              <div className="text-[11.5px] font-semibold text-slate-800 pt-0.5">
                {notice.subtitle}
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-600 mt-5">
              <span>Reference No.: {notice.reference_no || '—'}</span>
              <span>Date: {notice.issue_date}</span>
            </div>

            {notice.din ? (
              <div className="mt-3 px-3 py-2 rounded border border-blue-200 bg-blue-50 text-blue-700 font-mono text-[11px] font-semibold">
                DIN: {notice.din}
              </div>
            ) : (
              <div className="mt-3 px-3 py-2 rounded border border-red-200 bg-red-50 text-red-700 text-[11px] font-semibold">
                DIN: Not found on notice document
              </div>
            )}

            <div className="mt-4 text-[11.5px] space-y-1 text-slate-700">
              <div>
                To: <span className="font-semibold text-slate-900">Vardhan Autotech Ltd</span>
              </div>
              <div>GSTIN: {notice.gstin}</div>
              <div>Tax period: {notice.period_detail}</div>
            </div>

            <div className="mt-4 border border-slate-200 rounded overflow-hidden text-[11.5px]">
              <div className="bg-slate-50 px-3 py-2 font-semibold text-slate-700 flex justify-between border-b border-slate-200">
                <span>Discrepancy / Tax Demand</span>
                <span>Amount</span>
              </div>
              <div className="px-3 py-2.5 flex justify-between font-semibold text-slate-900">
                <span>{notice.amount_note}</span>
                <span className="tabular-nums">{notice.amount_formatted}</span>
              </div>
            </div>

            <p className="mt-5 text-[11.5px] leading-relaxed text-slate-600">
              You are hereby directed to submit your explanation in Form {notice.reply_form} on the GST common portal on or before{' '}
              <span className="font-semibold text-slate-800">{notice.deadline_short}</span>.
            </p>

            <div className="mt-8 text-right text-[11px] text-slate-600">
              <div className="font-semibold text-slate-800">Proper Officer</div>
              <div>{notice.authority}</div>
            </div>

            <div className="mt-6 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-[11px] text-slate-400">
              <Sparkles className="w-3.5 h-3.5 text-blue-500" />
              <span>Rendered from extracted portal record · Upload PDF for original scan</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
