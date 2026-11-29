import { useEffect, useRef, useState } from 'react'
import {
  Bold,
  Italic,
  List,
  Sparkles,
  RotateCw,
  Copy,
  Check,
  FileSpreadsheet,
  Plus,
  Download,
  ThumbsUp,
  ThumbsDown,
  CheckCircle2,
  Loader2,
} from 'lucide-react'
import NoticeDetailLayout from './NoticeDetailLayout'
import { useNotices } from '../context/NoticesContext'
import { generateDraftViaApi } from '../utils/apiClient'
import { downloadReconciliationCsv, downloadReplyAsPdf } from '../utils/pdf'

export default function ReplyDrafterTab() {
  const {
    reconciliation,
    draftsByNotice,
    updateDraft,
    feedbackByNotice,
    setDraftFeedback,
    checklistByNotice,
    toggleChecklistItem,
    setChecklistItemValue,
    approvalByNotice,
    requestApproval,
    drc03ArnByNotice,
    setDrc03Arn,
  } = useNotices()

  const { rows, summary } = reconciliation
  const textareaRef = useRef(null)

  const [generating, setGenerating] = useState(false)
  const [copied, setCopied] = useState(false)
  const [showArnInput, setShowArnInput] = useState(false)
  const [arnDraft, setArnDraft] = useState('')
  const [portalToast, setPortalToast] = useState('')

  return (
    <NoticeDetailLayout activeTab="reply">
      {({ notice, dinMissing }) => (
        <ReplyDrafterBody
          notice={notice}
          dinMissing={dinMissing}
          rows={rows}
          summary={summary}
          textareaRef={textareaRef}
          draftEntry={draftsByNotice[notice.id]}
          updateDraft={updateDraft}
          feedback={feedbackByNotice[notice.id]}
          setDraftFeedback={setDraftFeedback}
          checklistState={checklistByNotice[notice.id] || {}}
          toggleChecklistItem={toggleChecklistItem}
          setChecklistItemValue={setChecklistItemValue}
          approvalState={approvalByNotice[notice.id]}
          requestApproval={requestApproval}
          drc03Arn={drc03ArnByNotice[notice.id] || ''}
          setDrc03Arn={setDrc03Arn}
          generating={generating}
          setGenerating={setGenerating}
          copied={copied}
          setCopied={setCopied}
          showArnInput={showArnInput}
          setShowArnInput={setShowArnInput}
          arnDraft={arnDraft}
          setArnDraft={setArnDraft}
          portalToast={portalToast}
          setPortalToast={setPortalToast}
        />
      )}
    </NoticeDetailLayout>
  )
}

function ReplyDrafterBody({
  notice,
  dinMissing,
  rows,
  summary,
  textareaRef,
  draftEntry,
  updateDraft,
  feedback,
  setDraftFeedback,
  checklistState,
  toggleChecklistItem,
  setChecklistItemValue,
  approvalState,
  requestApproval,
  drc03Arn,
  setDrc03Arn,
  generating,
  setGenerating,
  copied,
  setCopied,
  showArnInput,
  setShowArnInput,
  arnDraft,
  setArnDraft,
  portalToast,
  setPortalToast,
}) {
  const handleGenerateDraft = async (customArn = drc03Arn) => {
    setGenerating(true)
    try {
      const res = await generateDraftViaApi({
        notice,
        reconciliationSummary: summary,
        drc03Arn: customArn,
      })
      updateDraft(notice.id, res.draft, '11:52 AM')
    } catch (err) {
      console.error('Draft generation error:', err)
    } finally {
      setGenerating(false)
    }
  }

  // Automatically fetch draft from /api/draft on first open
  useEffect(() => {
    if (!draftEntry?.text) {
      handleGenerateDraft(drc03Arn)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notice.id])

  const draftText = draftEntry?.text || ''
  const savedAt = draftEntry?.savedAt || '11:52 AM'

  const checklistItems = [
    {
      id: 'annexure_attached',
      label: `Annexure A reconciliation attached (${summary.invoiceCount} invoices)`,
      defaultChecked: true,
    },
    {
      id: 'amounts_match',
      label: `Amounts in reply match the breakdown (${summary.defensibleLakhs} / ${summary.reverseLakhs} / ${summary.pendingLakhs})`,
      defaultChecked: true,
    },
    {
      id: 'drc03_arn',
      label: `${summary.reverseLakhs} reversed via DRC-03 with interest, ARN added`,
      defaultChecked: false,
    },
    {
      id: 'pending_vendors_proof',
      label: `Proof requested from ${summary.pendingVendorCount} pending vendors`,
      defaultChecked: false,
    },
    {
      id: 'dsc_ready',
      label: 'Authorised signatory DSC / EVC ready on portal',
      defaultChecked: false,
    },
  ]

  const isChecked = (item) =>
    item.id in checklistState ? Boolean(checklistState[item.id]) : item.defaultChecked

  const completedCount = checklistItems.filter(isChecked).length

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draftText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback
    }
  }

  const applyWrapFormat = (prefix, suffix = prefix) => {
    const el = textareaRef.current
    if (!el) return
    const start = el.selectionStart
    const end = el.selectionEnd
    const selected = draftText.slice(start, end)
    const nextText =
      draftText.slice(0, start) + prefix + (selected || 'text') + suffix + draftText.slice(end)
    updateDraft(notice.id, nextText)
  }

  const handleSaveArn = (e) => {
    e.preventDefault()
    const cleanArn = arnDraft.trim()
    if (!cleanArn) return
    setDrc03Arn(notice.id, cleanArn)
    if (draftText.includes('[DRC-03 ARN]')) {
      updateDraft(notice.id, draftText.replace('[DRC-03 ARN]', cleanArn))
    }
    setChecklistItemValue(notice.id, 'drc03_arn', true)
    setShowArnInput(false)
  }

  const handleDownloadForPortal = () => {
    downloadReplyAsPdf(
      draftText,
      `${notice.reply_form || 'ASMT-11'}_Reply_${notice.gstin}.pdf`
    )
    downloadReconciliationCsv(rows, `Annexure_A_${notice.gstin}.csv`)
    setPortalToast('Downloaded ASMT-11 reply PDF and Annexure A reconciliation.')
    setTimeout(() => setPortalToast(''), 3000)
  }

  const currentVote = feedback?.vote

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Column: Editable Reply Draft + Annexures */}
      <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        {/* Editor Toolbar */}
        <div className="px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-white">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-0.5 pr-2 border-r border-slate-200">
              <button
                type="button"
                onClick={() => applyWrapFormat('**')}
                className="w-7 h-7 rounded hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
                title="Bold selection"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => applyWrapFormat('_')}
                className="w-7 h-7 rounded hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
                title="Italic selection"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => applyWrapFormat('\n• ', '')}
                className="w-7 h-7 rounded hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
                title="Insert bullet"
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-[11.5px] font-medium">
              <Sparkles className="w-3 h-3" />
              AI draft · edited by {notice.owner_name === 'Unassigned' ? 'Priya Nair' : notice.owner_name}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-50 text-slate-600 text-[12px] font-medium cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            <button
              type="button"
              disabled={generating}
              onClick={() => handleGenerateDraft(drc03Arn)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-50 text-slate-700 text-[12px] font-medium cursor-pointer disabled:opacity-50"
            >
              {generating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
              ) : (
                <RotateCw className="w-3.5 h-3.5 text-slate-500" />
              )}
              <span>Regenerate</span>
            </button>

            <span className="text-[11.5px] text-slate-400 pl-1">Saved {savedAt}</span>
          </div>
        </div>

        {/* Editable Textarea */}
        <div className="p-5">
          {generating && !draftText ? (
            <div className="h-[460px] flex items-center justify-center text-sm text-slate-500 gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              <span>Drafting ASMT-11 reply from verified reconciliation totals...</span>
            </div>
          ) : (
            <textarea
              ref={textareaRef}
              value={draftText}
              onChange={(e) => updateDraft(notice.id, e.target.value)}
              rows={24}
              aria-label="ASMT-11 reply draft editor"
              className="w-full min-h-[470px] resize-y text-[13.5px] leading-[1.65] text-slate-800 font-normal focus:outline-none bg-transparent"
            />
          )}
        </div>

        {/* Annexures Footer */}
        <div className="px-5 py-4 border-t border-slate-100 bg-slate-50/40">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
            ANNEXURES
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => downloadReconciliationCsv(rows, `Annexure_A_${notice.gstin}.csv`)}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-blue-300 transition-colors text-left cursor-pointer"
            >
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[12.5px] font-semibold text-slate-800">
                  Annexure A – Invoice-wise reconciliation.xlsx
                </div>
                <div className="text-[11px] text-slate-400">
                  {summary.invoiceCount} invoices · {summary.vendorCount} vendors · auto-attached from
                  breakdown
                </div>
              </div>
              <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[11px] font-semibold ml-1">
                Auto
              </span>
            </button>

            {drc03Arn ? (
              <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[12px] text-emerald-800 font-medium">
                DRC-03 ARN attached: <span className="font-mono font-semibold">{drc03Arn}</span>
              </div>
            ) : !showArnInput ? (
              <button
                type="button"
                onClick={() => setShowArnInput(true)}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-dashed border-slate-300 hover:border-blue-400 text-[12.5px] font-medium text-slate-600 hover:text-blue-700 bg-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add DRC-03 challan</span>
              </button>
            ) : (
              <form onSubmit={handleSaveArn} className="flex items-center gap-2">
                <input
                  type="text"
                  value={arnDraft}
                  onChange={(e) => setArnDraft(e.target.value)}
                  placeholder="Enter DRC-03 ARN (e.g. AA2711260094812)"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-[12.5px] w-60 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg bg-[#2563EB] text-white text-[12px] font-semibold cursor-pointer"
                >
                  Save
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Right Column: Approval, Checklist, Actions, Feedback */}
      <div className="lg:col-span-4 space-y-4">
        {/* Approval Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-3.5">
          <h2 className="text-[14px] font-semibold text-slate-900">Approval</h2>

          <div className="flex items-start gap-3">
            <div className="w-5 h-5 rounded-full bg-[#2563EB] text-white flex items-center justify-center mt-0.5 shrink-0">
              <Check className="w-3 h-3" />
            </div>
            <div>
              <div className="text-[13px] font-semibold text-slate-800">Drafted by Priya Nair</div>
              <div className="text-[11.5px] text-slate-400">
                Tax Executive · today, {savedAt}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            {approvalState?.requested ? (
              <div className="w-5 h-5 rounded-full bg-amber-100 border border-amber-400 text-amber-700 flex items-center justify-center mt-0.5 shrink-0">
                <Check className="w-3 h-3" />
              </div>
            ) : (
              <div className="w-5 h-5 rounded-full border-2 border-slate-200 mt-0.5 shrink-0" />
            )}
            <div>
              <div className="text-[13px] font-semibold text-slate-800">
                Approval by Rohit Malhotra
              </div>
              <div className="text-[11.5px] text-slate-400">
                {approvalState?.requested
                  ? `Requested today, ${approvalState.requestedAt}`
                  : 'Senior Manager – Indirect Tax · not requested yet'}
              </div>
            </div>
          </div>
        </div>

        {/* Before You Submit Checklist */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[14px] font-semibold text-slate-900">Before you submit</h2>
            <span className="text-[12px] font-medium text-slate-400 tabular-nums">
              {completedCount} of {checklistItems.length}
            </span>
          </div>

          <div className="space-y-2.5">
            {checklistItems.map((item) => {
              const checked = isChecked(item)
              return (
                <label
                  key={item.id}
                  className="flex items-start gap-2.5 text-[12.5px] cursor-pointer select-none group"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleChecklistItem(notice.id, item.id, item.defaultChecked)}
                    className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#2563EB] focus:ring-blue-500 cursor-pointer"
                  />
                  <span
                    className={
                      checked
                        ? 'text-slate-400 line-through'
                        : 'text-slate-700 group-hover:text-slate-900'
                    }
                  >
                    {item.label}
                  </span>
                </label>
              )
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={dinMissing || approvalState?.requested}
            onClick={() => requestApproval(notice.id)}
            className="w-full py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-[13.5px] font-semibold shadow-xs transition-colors cursor-pointer disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed"
          >
            {approvalState?.requested ? 'Approval requested ✓' : 'Request approval'}
          </button>

          <button
            type="button"
            onClick={handleDownloadForPortal}
            className="w-full py-2.5 px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-[13.5px] font-semibold shadow-2xs transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-600" />
            <span>Download for portal</span>
          </button>

          <p className="text-[11.5px] text-slate-400 leading-relaxed">
            Downloads the reply as PDF plus Annexure A, ready to upload in ASMT-11 on the GST
            portal.
          </p>

          {portalToast && (
            <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-[12px] text-emerald-800 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{portalToast}</span>
            </div>
          )}
        </div>

        {/* Feedback Card */}
        <div className="bg-white rounded-xl border border-slate-200 px-5 py-3.5 shadow-2xs flex items-center justify-between">
          <span className="text-[12.5px] font-medium text-slate-600">Was this draft useful?</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Thumbs up"
              onClick={() => setDraftFeedback(notice.id, 'up')}
              className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                currentVote === 'up'
                  ? 'bg-blue-50 border-blue-400 text-blue-600'
                  : 'border-slate-200 text-slate-500 hover:bg-slate-50'
              }`}
            >
              <ThumbsUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Thumbs down"
              onClick={() => setDraftFeedback(notice.id, 'down')}
              className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                currentVote === 'down'
                  ? 'bg-red-50 border-red-400 text-red-600'
                  : 'border-slate-200 text-slate-500 hover:bg-slate-50'
              }`}
            >
              <ThumbsDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
