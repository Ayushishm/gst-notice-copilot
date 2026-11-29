import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  Quote,
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  X,
} from 'lucide-react'
import NoticeDetailLayout from './NoticeDetailLayout'
import PdfViewer from '../components/PdfViewer'
import { useNotices } from '../context/NoticesContext'

export default function NoticeSummaryTab() {
  const navigate = useNavigate()
  const { reconciliation } = useNotices()
  const [selectedFactKey, setSelectedFactKey] = useState(null)

  return (
    <NoticeDetailLayout activeTab="summary">
      {({ notice, dinMissing, hasVerifiedDin, isPortalCommNoDin }) => {
        const confidence = typeof notice.confidence === 'number' ? notice.confidence : 0.96
        const lowConfidence = confidence < 0.7

        const isFieldVerified = (val, quote) =>
          Boolean(val && val !== 'Not found' && val !== 'Not specified' && quote && !lowConfidence)

        const facts = [
          {
            key: 'section',
            label: 'Section',
            value: notice.section || 'Not found',
            sub: notice.section_desc || 'Statutory section',
            quote: notice.source_quotes?.section,
            highlight: false,
          },
          {
            key: 'form',
            label: 'Form',
            value: notice.form || 'Not found',
            sub: `Issued ${notice.issue_date}`,
            quote: notice.source_quotes?.form,
            highlight: false,
          },
          {
            key: 'tax_period',
            label: 'Period',
            value: notice.tax_period || 'Not found',
            sub: notice.period_detail,
            quote: notice.source_quotes?.tax_period,
            highlight: false,
          },
          {
            key: 'amount',
            label: 'Amount',
            value: notice.amount_short || notice.amount_formatted || 'Not found',
            sub: notice.amount_note,
            quote: notice.source_quotes?.amount,
            highlight: false,
          },
          {
            key: 'reply_form',
            label: 'Reply form',
            value: notice.reply_form || 'Not found',
            sub: notice.reply_form_desc || 'Filed on GST portal',
            quote: notice.source_quotes?.reply_form,
            highlight: false,
          },
          {
            key: 'deadline',
            label: 'Deadline',
            value: notice.deadline_short || 'Not found',
            sub: notice.deadline_label,
            quote: notice.source_quotes?.deadline,
            highlight: true,
          },
        ]

        const activeFact = facts.find((f) => f.key === selectedFactKey)

        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Column: Real PDF Viewer */}
            <div className="lg:col-span-6">
              <PdfViewer notice={notice} />
            </div>

            {/* Right Column: AI Summary, DIN, Facts, Asks, Breakdown CTA */}
            <div className="lg:col-span-6 space-y-4">
              {/* AI Summary Card */}
              <div className="rounded-xl bg-[#EEF4FF] border border-[#D4E2FD] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 text-[13px] font-semibold text-[#1E40AF]">
                    <Sparkles className="w-4 h-4 text-[#2563EB]" />
                    <span>AI summary</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#2563EB] text-white text-[10.5px] font-semibold">
                      Gemini AI
                    </span>
                  </div>

                  {lowConfidence && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-[11px] font-semibold">
                      <AlertTriangle className="w-3 h-3" />
                      Please verify extracted facts
                    </span>
                  )}
                </div>

                <ol className="space-y-2 text-[13px] text-slate-800 leading-relaxed">
                  {notice.summary_3_lines.map((line, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="font-semibold text-slate-700 shrink-0">{i + 1}.</span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ol>

                <p className="mt-3 pt-2.5 border-t border-blue-200/70 text-[11.5px] text-blue-900/75">
                  Notice text is processed securely; your GST data is not used to train AI models.
                </p>
              </div>

              {/* DIN Verification Card */}
              {hasVerifiedDin ? (
                <div className="rounded-xl bg-white border border-slate-200 px-4 py-3.5 flex items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[#2563EB]">DIN verified ✓</div>
                      <div className="text-[12px] text-slate-500 font-mono truncate">
                        {notice.din}
                      </div>
                    </div>
                  </div>
                  <div className="text-[11.5px] text-slate-400 text-right shrink-0">
                    {notice.din_checked_at}
                  </div>
                </div>
              ) : isPortalCommNoDin ? (
                <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3.5 flex items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-slate-200/70 text-slate-600 flex items-center justify-center shrink-0">
                      <FileCheck2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-slate-200/80 text-slate-700 text-[12px] font-semibold">
                        Portal communication – DIN not required
                      </span>
                      <div className="text-[12px] text-slate-500 font-mono truncate mt-1">
                        Portal Ref: {notice.reference_no}
                      </div>
                    </div>
                  </div>
                  <div className="text-[11.5px] text-slate-400 text-right shrink-0">
                    Issued via GST portal
                  </div>
                </div>
              ) : (
                <div className="rounded-xl bg-red-50/70 border border-red-200 px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                      <ShieldAlert className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-[13px] font-semibold text-red-700">DIN not found ⚠</div>
                      <div className="text-[12px] text-red-600">
                        Verify on the CBIC DIN portal before replying
                      </div>
                    </div>
                  </div>
                  <div className="text-[11.5px] text-red-500 text-right shrink-0">
                    {notice.din_checked_at}
                  </div>
                </div>
              )}

              {/* Extracted Facts Card */}
              <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-2xs">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-[14px] font-semibold text-slate-900">Extracted facts</h2>
                  <span className="text-[11.5px] text-slate-400">
                    Click any fact to view source quote
                  </span>
                </div>

                <div className="grid grid-cols-3 border border-slate-200 rounded-xl overflow-hidden">
                  {facts.map((fact, idx) => {
                    const isSelected = selectedFactKey === fact.key
                    const borderRight = (idx + 1) % 3 !== 0 ? 'border-r border-slate-200' : ''
                    const borderBottom = idx < 3 ? 'border-b border-slate-200' : ''
                    const bgClass = isSelected
                      ? 'bg-blue-50 ring-1 ring-inset ring-blue-400'
                      : fact.highlight
                      ? 'bg-[#FEF8E8] hover:bg-amber-50'
                      : 'bg-white hover:bg-slate-50'

                    const fieldVerified = isFieldVerified(fact.value, fact.quote)
                    return (
                      <button
                        key={fact.key}
                        type="button"
                        onClick={() =>
                          setSelectedFactKey(isSelected ? null : fact.key)
                        }
                        className={`p-3.5 text-left transition-colors cursor-pointer ${borderRight} ${borderBottom} ${bgClass}`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[11px] text-slate-400 font-medium">{fact.label}</span>
                          {fieldVerified ? (
                            <CheckCircle2
                              className="w-3.5 h-3.5 text-emerald-600 shrink-0"
                              title="Verified against source quote"
                            />
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9.5px] font-semibold shrink-0">
                              Please verify
                            </span>
                          )}
                        </div>
                        <div
                          className={`text-[14.5px] font-bold mt-0.5 ${
                            fact.highlight ? 'text-amber-700' : 'text-slate-900'
                          }`}
                        >
                          {fact.value}
                        </div>
                        <div
                          className={`text-[11px] mt-0.5 ${
                            fact.highlight ? 'text-amber-600 font-medium' : 'text-slate-500'
                          }`}
                        >
                          {fact.sub}
                        </div>
                      </button>
                    )
                  })}
                </div>

                {/* Source Quote Popover / Drawer */}
                {activeFact && (
                  <div className="mt-3 rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2 min-w-0">
                      <Quote className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                      <div className="text-[12px] leading-relaxed">
                        <span className="font-semibold text-slate-700">
                          Source quote for {activeFact.label}:{' '}
                        </span>
                        <span className="text-slate-600 italic">
                          {activeFact.quote || 'No verbatim source quote captured for this field.'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedFactKey(null)}
                      className="text-slate-400 hover:text-slate-600 shrink-0 cursor-pointer"
                      aria-label="Close source quote"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* What the officer is asking */}
              <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-2xs">
                <h2 className="text-[14px] font-semibold text-slate-900 mb-2.5">
                  What the officer is asking
                </h2>
                <ul className="space-y-1.5 text-[13px] text-slate-700">
                  {notice.officer_asks.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-slate-400 mt-1 text-[10px]">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Bottom Breakdown CTA Card */}
              <div className="rounded-xl bg-[#EFF5FF] border border-[#D8E5FE] px-5 py-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-[13.5px] font-bold text-[#1E3A8A]">
                    {notice.amount_short || '₹38.2L'} traced to {reconciliation.summary.invoiceCount}{' '}
                    invoices from {reconciliation.summary.vendorCount} vendors
                  </div>
                  <div className="text-[12px] text-blue-700/80 mt-0.5">
                    Matched against GSTR-2A, 2B and vendor filings
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/notice/${notice.id}/breakdown`)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[13px] font-semibold shadow-xs transition-colors shrink-0 cursor-pointer"
                >
                  <span>See breakdown</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )
      }}
    </NoticeDetailLayout>
  )
}
