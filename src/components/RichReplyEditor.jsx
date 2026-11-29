import { useEffect, useRef, useState } from 'react'
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  CheckCircle2,
  Indent,
  Italic,
  List,
  ListOrdered,
  Loader2,
  Outdent,
  Redo2,
  RemoveFormatting,
  Sparkles,
  Strikethrough,
  Underline,
  Undo2,
  AlertTriangle,
} from 'lucide-react'
import { richHtmlToPlainText } from '../utils/pdf'

const QUICK_PROMPTS = [
  { label: 'Formal legal tone', prompt: 'Rewrite in a more formal GST tribunal/adjudication legal tone while keeping every number and date unchanged.' },
  { label: 'Cite Sec 16(2)(aa)', prompt: 'Add a concise legal submission citing Section 16(2)(aa) and Rule 36(4) for the defensible ITC portion.' },
  { label: 'Personal hearing', prompt: 'Add a formal request for an opportunity of personal hearing under Section 75(4) before any adverse order is passed.' },
  { label: 'Make concise', prompt: 'Make the reply sharper and more concise while keeping all required sections and exact figures.' },
]

export default function RichReplyEditor({
  htmlValue,
  syncKey,
  generating,
  refining,
  aiMode,
  summary,
  onContentChange,
  onRefineWithGemini,
}) {
  const editorRef = useRef(null)
  const [activeFormats, setActiveFormats] = useState({})
  const [blockType, setBlockType] = useState('p')
  const [fontSize, setFontSize] = useState('3')
  const [customPrompt, setCustomPrompt] = useState('')
  const [mathCheck, setMathCheck] = useState(null)

  // Only push HTML into contentEditable when syncKey changes (initial load, regenerate, ARN insert, Gemini refine)
  useEffect(() => {
    const el = editorRef.current
    if (!el) return
    if (el.innerHTML !== htmlValue) {
      el.innerHTML = htmlValue || ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncKey])

  const refreshToolbarState = () => {
    try {
      setActiveFormats({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strikeThrough: document.queryCommandState('strikeThrough'),
        insertUnorderedList: document.queryCommandState('insertUnorderedList'),
        insertOrderedList: document.queryCommandState('insertOrderedList'),
        justifyLeft: document.queryCommandState('justifyLeft'),
        justifyCenter: document.queryCommandState('justifyCenter'),
        justifyRight: document.queryCommandState('justifyRight'),
        justifyFull: document.queryCommandState('justifyFull'),
      })
      const currentBlock = (document.queryCommandValue('formatBlock') || 'p')
        .toLowerCase()
        .replace(/[<>]/g, '')
      if (['p', 'h1', 'h2', 'blockquote'].includes(currentBlock)) {
        setBlockType(currentBlock)
      }
    } catch {
      // Ignore queryCommand errors in non-selection states
    }
  }

  const emitChange = () => {
    const el = editorRef.current
    if (!el) return
    const nextHtml = el.innerHTML
    const nextPlain = richHtmlToPlainText(nextHtml)
    onContentChange(nextPlain, nextHtml)
  }

  const exec = (cmd, val = null) => {
    const el = editorRef.current
    if (!el) return
    el.focus()
    document.execCommand(cmd, false, val)
    refreshToolbarState()
    emitChange()
  }

  const handleBlockChange = (tag) => {
    setBlockType(tag)
    exec('formatBlock', `<${tag}>`)
  }

  const handleSizeChange = (size) => {
    setFontSize(size)
    exec('fontSize', size)
  }

  const handleAskSubmit = (e) => {
    e.preventDefault()
    const clean = customPrompt.trim()
    if (!clean || refining) return
    onRefineWithGemini(clean)
    setCustomPrompt('')
  }

  const handleVerifyMath = () => {
    const plain = richHtmlToPlainText(editorRef.current?.innerHTML || htmlValue || '')
    const expected = [
      { label: 'Total Discrepancy', val: summary.totalFormatted },
      { label: 'Defensible ITC', val: summary.defensibleFormatted },
      { label: 'Must Reverse', val: summary.reverseFormatted },
      { label: 'Pending Vendors', val: summary.pendingFormatted },
    ]
    const missing = expected.filter((item) => item.val && !plain.includes(item.val))
    setMathCheck({
      ok: missing.length === 0,
      missing: missing.map((m) => `${m.label} (${m.val})`),
    })
    setTimeout(() => setMathCheck(null), 5000)
  }

  const plainText = richHtmlToPlainText(htmlValue || '')
  const wordCount = plainText ? plainText.trim().split(/\s+/).length : 0
  const charCount = plainText.length

  const tbBtn = (active) =>
    `w-7 h-7 rounded flex items-center justify-center transition-colors cursor-pointer ${
      active
        ? 'bg-blue-100 text-[#2563EB] border border-blue-200'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`

  return (
    <div className="flex flex-col">
      {/* Word-Style Formatting Ribbon */}
      <div className="px-3.5 py-2 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center gap-1.5">
        {/* Undo / Redo */}
        <div className="flex items-center gap-0.5 pr-1.5 border-r border-slate-200">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('undo')}
            className={tbBtn(false)}
            title="Undo (Ctrl/Cmd+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('redo')}
            className={tbBtn(false)}
            title="Redo (Ctrl/Cmd+Y)"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Block Style & Font Size */}
        <div className="flex items-center gap-1.5 pr-1.5 border-r border-slate-200">
          <select
            aria-label="Block style"
            value={blockType}
            onChange={(e) => handleBlockChange(e.target.value)}
            className="h-7 bg-white border border-slate-200 rounded px-2 text-[12px] font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
          >
            <option value="p">Normal text</option>
            <option value="h1">Heading 1</option>
            <option value="h2">Heading 2</option>
            <option value="blockquote">Legal Quote / Block</option>
          </select>

          <select
            aria-label="Font size"
            value={fontSize}
            onChange={(e) => handleSizeChange(e.target.value)}
            className="h-7 bg-white border border-slate-200 rounded px-2 text-[12px] font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
          >
            <option value="2">12 pt</option>
            <option value="3">13.5 pt</option>
            <option value="4">15 pt</option>
            <option value="5">18 pt</option>
          </select>
        </div>

        {/* Inline Styles: B I U S */}
        <div className="flex items-center gap-0.5 pr-1.5 border-r border-slate-200">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('bold')}
            className={tbBtn(activeFormats.bold)}
            title="Bold (Ctrl/Cmd+B)"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('italic')}
            className={tbBtn(activeFormats.italic)}
            title="Italic (Ctrl/Cmd+I)"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('underline')}
            className={tbBtn(activeFormats.underline)}
            title="Underline (Ctrl/Cmd+U)"
          >
            <Underline className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('strikeThrough')}
            className={tbBtn(activeFormats.strikeThrough)}
            title="Strikethrough"
          >
            <Strikethrough className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Lists & Indentation */}
        <div className="flex items-center gap-0.5 pr-1.5 border-r border-slate-200">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('insertUnorderedList')}
            className={tbBtn(activeFormats.insertUnorderedList)}
            title="Bullet list (Point-wise)"
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('insertOrderedList')}
            className={tbBtn(activeFormats.insertOrderedList)}
            title="Numbered list"
          >
            <ListOrdered className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('outdent')}
            className={tbBtn(false)}
            title="Decrease indent"
          >
            <Outdent className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('indent')}
            className={tbBtn(false)}
            title="Increase indent"
          >
            <Indent className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Alignment & Clear */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('justifyLeft')}
            className={tbBtn(activeFormats.justifyLeft)}
            title="Align left"
          >
            <AlignLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('justifyCenter')}
            className={tbBtn(activeFormats.justifyCenter)}
            title="Align center"
          >
            <AlignCenter className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('justifyRight')}
            className={tbBtn(activeFormats.justifyRight)}
            title="Align right"
          >
            <AlignRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('justifyFull')}
            className={tbBtn(activeFormats.justifyFull)}
            title="Justify"
          >
            <AlignJustify className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('removeFormat')}
            className={tbBtn(false)}
            title="Clear formatting"
          >
            <RemoveFormatting className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Gemini AI Writing Assistant Strip */}
      <div className="px-4 py-2.5 border-b border-blue-100 bg-gradient-to-r from-[#EEF4FF] via-[#F5F8FF] to-[#EEF4FF] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#2563EB] text-white text-[11px] font-semibold shadow-2xs">
              <Sparkles className={`w-3 h-3 ${refining || generating ? 'animate-pulse' : ''}`} />
              <span>Gemini AI Copilot</span>
            </span>
            <span className="text-[11.5px] font-medium text-blue-900/80">
              {refining
                ? 'Gemini is refining your reply...'
                : aiMode === 'gemini'
                ? 'Active · verified reconciliation figures locked'
                : 'Ready to assist · verified reconciliation figures locked'}
            </span>
          </div>

          <button
            type="button"
            onClick={handleVerifyMath}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-blue-200 hover:border-blue-400 text-[#1E40AF] text-[11.5px] font-semibold cursor-pointer"
          >
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>Verify figures</span>
          </button>
        </div>

        <p className="text-[11px] text-blue-900/70">
          Notice text is processed securely; your GST data is not used to train AI models.
        </p>

        <div className="flex flex-wrap items-center gap-1.5">
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp.label}
              type="button"
              disabled={refining || generating}
              onClick={() => onRefineWithGemini(qp.prompt)}
              className="px-2.5 py-1 rounded-full bg-white/90 hover:bg-white border border-blue-200/80 hover:border-blue-400 text-[11.5px] font-medium text-slate-700 hover:text-[#1E40AF] transition-colors cursor-pointer disabled:opacity-50"
            >
              ✦ {qp.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleAskSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            disabled={refining || generating}
            placeholder="Ask Gemini to edit or add a clause (e.g. 'Add request for waiver of penalty u/s 73')..."
            className="flex-1 bg-white border border-blue-200 rounded-lg px-3 py-1.5 text-[12.5px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
          />
          <button
            type="submit"
            disabled={refining || generating || !customPrompt.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[12px] font-semibold cursor-pointer disabled:opacity-50 shrink-0"
          >
            {refining ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>{refining ? 'Refining…' : 'Ask Gemini'}</span>
          </button>
        </form>

        {mathCheck && (
          <div
            className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-[12px] font-medium ${
              mathCheck.ok
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border border-amber-200 text-amber-800'
            }`}
          >
            {mathCheck.ok ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>
                  All verified figures match the reconciliation engine ({summary.totalFormatted} total
                  = {summary.defensibleFormatted} + {summary.reverseFormatted} +{' '}
                  {summary.pendingFormatted}).
                </span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Missing from draft: {mathCheck.missing.join(', ')}</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Word-Like Document Page Surface */}
      <div className="p-4 sm:p-5 bg-slate-100/70">
        {generating && !htmlValue ? (
          <div className="h-[460px] bg-white rounded-lg border border-slate-200/80 flex items-center justify-center text-sm text-slate-500 gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
            <span>Gemini is drafting your ASMT-11 reply from verified reconciliation totals...</span>
          </div>
        ) : (
          <div className="relative bg-white rounded-lg border border-slate-200/90 shadow-xs px-7 py-6 min-h-[470px]">
            {refining && (
              <div className="absolute inset-0 bg-white/75 backdrop-blur-[1px] z-10 rounded-lg flex items-center justify-center gap-2 text-[13px] font-medium text-[#1E40AF]">
                <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
                <span>Gemini is updating your reply...</span>
              </div>
            )}
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              aria-label="ASMT-11 rich reply draft editor"
              onInput={emitChange}
              onKeyUp={refreshToolbarState}
              onMouseUp={refreshToolbarState}
              className="rich-reply-editor min-h-[420px] text-[13.5px] leading-[1.7] text-slate-800 focus:outline-none"
            />
          </div>
        )}

        <div className="mt-2 px-1 flex items-center justify-between text-[11.5px] text-slate-400">
          <span>Tip: Select any text to apply Bold, Italic, Underline, Block Headings, or Lists</span>
          <span className="tabular-nums">
            {wordCount} words · {charCount} chars
          </span>
        </div>
      </div>
    </div>
  )
}
