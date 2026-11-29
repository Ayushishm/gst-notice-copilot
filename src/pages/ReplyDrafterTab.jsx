import { useEffect, useState } from 'react'
import {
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
import RichReplyEditor from '../components/RichReplyEditor'
import { useNotices } from '../context/NoticesContext'
import { generateDraftViaApi } from '../utils/apiClient'
import { downloadReconciliationCsv, downloadReplyAsPdf, textToRichHtml } from '../utils/pdf'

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
    caReviewByNotice,
    updateCaReview,
    drc03ArnByNotice,
    setDrc03Arn,
  } = useNotices()

  const { rows, summary } = reconciliation

  const [generating, setGenerating] = useState(false)
  const [refining, setRefining] = useState(false)
  const [copied, setCopied] = useState(false)
  const [showArnInput, setShowArnInput] = useState(false)
  const [arnDraft, setArnDraft] = useState('')
  const [portalToast, setPortalToast] = useState('')
  const [syncKey, setSyncKey] = useState(0)

  return (
    <NoticeDetailLayout activeTab="reply">
      {({ notice, dinMissing }) => (
        <ReplyDrafterBody
          notice={notice}
          dinMissing={dinMissing}
          rows={rows}
          summary={summary}
          draftEntry={draftsByNotice[notice.id]}
          updateDraft={updateDraft}
          feedback={feedbackByNotice[notice.id]}
          setDraftFeedback={setDraftFeedback}
          checklistState={checklistByNotice[notice.id] || {}}
          toggleChecklistItem={toggleChecklistItem}
          setChecklistItemValue={setChecklistItemValue}
          approvalState={approvalByNotice[notice.id]}
          requestApproval={requestApproval}
          caReviewState={caReviewByNotice[notice.id]}
          updateCaReview={updateCaReview}
          drc03Arn={drc03ArnByNotice[notice.id] || ''}
          setDrc03Arn={setDrc03Arn}
          generating={generating}
          setGenerating={setGenerating}
          refining={refining}
          setRefining={setRefining}
          copied={copied}
          setCopied={setCopied}
          showArnInput={showArnInput}
          setShowArnInput={setShowArnInput}
          arnDraft={arnDraft}
          setArnDraft={setArnDraft}
          portalToast={portalToast}
          setPortalToast={setPortalToast}
          syncKey={syncKey}
          setSyncKey={setSyncKey}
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
  draftEntry,
  updateDraft,
  feedback,
  setDraftFeedback,
  checklistState,
  toggleChecklistItem,
  setChecklistItemValue,
  approvalState,
  requestApproval,
  caReviewState,
  updateCaReview,
  drc03Arn,
  setDrc03Arn,
  generating,
  setGenerating,
  refining,
  setRefining,
  copied,
  setCopied,
  showArnInput,
  setShowArnInput,
  arnDraft,
  setArnDraft,
  portalToast,
  setPortalToast,
  syncKey,
  setSyncKey,
}) {
  const handleGenerateDraft = async (customArn = drc03Arn) => {
    setGenerating(true)
    try {
      const res = await generateDraftViaApi({
        notice,
        reconciliationSummary: summary,
        drc03Arn: customArn,
      })
      const html = textToRichHtml(res.draft)
      updateDraft(notice.id, res.draft, null, {
        html,
        mode: res.mode,
        model: res.model,
      })
      setSyncKey((k) => k + 1)
    } catch (err) {
      console.error('Draft generation error:', err)
    } finally {
      setGenerating(false)
    }
  }

  const handleRefineWithGemini = async (instruction) => {
    setRefining(true)
    try {
      const res = await generateDraftViaApi({
        notice,
        reconciliationSummary: summary,
        drc03Arn,
        currentDraft: draftText,
        instruction,
      })
      const html = textToRichHtml(res.draft)
      updateDraft(notice.id, res.draft, null, {
        html,
        mode: res.mode,
        model: res.model,
      })
      setSyncKey((k) => k + 1)
    } catch (err) {
      console.error('Gemini refine error:', err)
    } finally {
      setRefining(false)
    }
  }

  // Automatically fetch draft from /api/draft on first open
  useEffect(() => {
    if (!draftEntry?.text) {
      handleGenerateDraft(drc03Arn)
    } else {
      setSyncKey((k) => k + 1)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notice.id])

  const draftText = draftEntry?.text || ''
  const draftHtml = draftEntry?.html ?? (draftText ? textToRichHtml(draftText) : '')
  const savedAt = draftEntry?.savedAt || 'just now'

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
      id: 'pending_vendors_requested',
      label: `Proof requested from ${summary.pendingVendorCount} pending vendors`,
      defaultChecked: true,
    },
    {
      id: 'pending_vendors_received',
      label: `Proof received from 0/${summary.pendingVendorCount} pending vendors`,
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

  const handleSaveArn = (e) => {
    e.preventDefault()
    const cleanArn = arnDraft.trim()
    if (!cleanArn) return
    setDrc03Arn(notice.id, cleanArn)
    if (draftText.includes('[DRC-03 ARN]')) {
      const nextText = draftText.replace('[DRC-03 ARN]', cleanArn)
      const nextHtml = draftHtml.replace('[DRC-03 ARN]', cleanArn)
      updateDraft(notice.id, nextText, null, { html: nextHtml })
      setSyncKey((k) => k + 1)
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
      {/* Left Column: Word-Like Rich Editor + Gemini AI + Annexures */}
      <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        {/* Top Document Header Bar */}
        <div className="px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-white">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-[11.5px] font-semibold border border-blue-200/70">
              <Sparkles className="w-3 h-3 text-[#2563EB]" />
              Drafted with Gemini · edited by{' '}
              {notice.owner_name === 'Unassigned' ? 'Priya Nair' : notice.owner_name}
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
              disabled={generating || refining}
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

        {/* Word-style Rich Editor + Gemini Copilot */}
        <RichReplyEditor
          htmlValue={draftHtml}
          syncKey={`${notice.id}-${syncKey}`}
          generating={generating}
          refining={refining}
          aiMode={draftEntry?.mode}
          summary={summary}
          onContentChange={(nextPlain, nextHtml) =>
            updateDraft(notice.id, nextPlain, null, { html: nextHtml })
          }
          onRefineWithGemini={handleRefineWithGemini}
        />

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

          {/* Step 1: Executive */}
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

          {/* Step 2: Optional External Reviewer (CA) */}
          <div className="flex items-start gap-3">
            {caReviewState?.status === 'approved' ? (
              <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center mt-0.5 shrink-0">
                <Check className="w-3 h-3" />
              </div>
            ) : caReviewState?.status === 'requested' ? (
              <div className="w-5 h-5 rounded-full bg-amber-100 border border-amber-400 text-amber-700 flex items-center justify-center mt-0.5 shrink-0">
                <Check className="w-3 h-3" />
              </div>
            ) : (
              <div className="w-5 h-5 rounded-full border-2 border-dashed border-slate-300 mt-0.5 shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[13px] font-semibold text-slate-800">
                  External reviewer (CA)
                </span>
                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-medium">
                  Optional
                </span>
              </div>
              <div className="text-[11.5px] text-slate-400 mt-0.5">
                {caReviewState?.status === 'approved'
                  ? `Reviewed by ${caReviewState.reviewerName} · ${caReviewState.timestamp}`
                  : caReviewState?.status === 'requested'
                  ? `Requested from ${caReviewState.reviewerName} · ${caReviewState.timestamp}`
                  : caReviewState?.status === 'skipped'
                  ? 'Skipped for this submission'
                  : 'M/s Desai & Associates · not requested'}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                {caReviewState?.status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() =>
                      updateCaReview(
                        notice.id,
                        caReviewState?.status === 'requested' ? 'approved' : 'requested'
                      )
                    }
                    className="px-2 py-0.5 rounded border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:text-[#2563EB] text-[11px] font-medium text-slate-700 cursor-pointer"
                  >
                    {caReviewState?.status === 'requested'
                      ? 'Mark CA reviewed'
                      : 'Request CA review'}
                  </button>
                )}
                {caReviewState?.status !== 'skipped' && caReviewState?.status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => updateCaReview(notice.id, 'skipped')}
                    className="px-2 py-0.5 rounded text-[11px] text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    Skip
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Step 3: Manager */}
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
                    className="mt-0.5 w-4 h-4 rounded border-slate-300 accent-[#2563EB] focus:ring-blue-500 cursor-pointer"
                  />
                  <span
                    className={
                      checked
                        ? 'text-slate-700 font-medium'
                        : 'text-slate-600 group-hover:text-slate-900'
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
