import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Send, Download, ArrowRight, Search, CheckCircle2, X, MessageSquarePlus } from 'lucide-react'
import NoticeDetailLayout from './NoticeDetailLayout'
import { useNotices } from '../context/NoticesContext'
import { ACTION_LABELS, RISK_META, formatINR, formatLakhs } from '../utils/reconcile'
import { downloadReconciliationCsv } from '../utils/pdf'

export default function MismatchBreakdownTab() {
  const navigate = useNavigate()
  const { reconciliation, searchQuery, setRowActionOverride } = useNotices()
  const { rows, summary } = reconciliation

  const [selectedReason, setSelectedReason] = useState(null)
  const [selectedAction, setSelectedAction] = useState(null)
  const [tableSearch, setTableSearch] = useState('')
  const [showAll, setShowAll] = useState(false)
  const [page, setPage] = useState(1)
  const [reminderSentToast, setReminderSentToast] = useState(false)
  const [editingNoteRowId, setEditingNoteRowId] = useState(null)
  const [noteDraft, setNoteDraft] = useState('')

  const pageSize = 10

  const filteredRows = useMemo(() => {
    const q = (tableSearch || searchQuery).trim().toLowerCase()
    return rows.filter((r) => {
      const effectiveAction = r.effectiveAction || r.action
      if (selectedReason && r.reason !== selectedReason) return false
      if (selectedAction && effectiveAction !== selectedAction) return false
      if (!q) return true
      return (
        r.vendor.toLowerCase().includes(q) ||
        r.gstin.toLowerCase().includes(q) ||
        r.invoiceNo.toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q) ||
        effectiveAction.toLowerCase().includes(q) ||
        (r.whyLine || '').toLowerCase().includes(q)
      )
    })
  }, [rows, selectedReason, selectedAction, tableSearch, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const safePage = Math.min(page, totalPages)

  const visibleRows = useMemo(() => {
    if (showAll) return filteredRows
    const start = (safePage - 1) * pageSize
    return filteredRows.slice(start, start + pageSize)
  }, [filteredRows, showAll, safePage])

  const handleToggleReason = (reason) => {
    setPage(1)
    setSelectedAction(null)
    setSelectedReason((prev) => (prev === reason ? null : reason))
  }

  const handleSelectMatrixCell = (reason, action) => {
    setPage(1)
    if (selectedReason === reason && selectedAction === action) {
      setSelectedReason(null)
      setSelectedAction(null)
    } else {
      setSelectedReason(reason)
      setSelectedAction(action)
    }
  }

  const handleSaveNote = (row) => {
    const currentAction = row.overrideAction || row.action
    setRowActionOverride(row.id, currentAction === row.action && !noteDraft.trim() ? null : currentAction, noteDraft.trim())
    setEditingNoteRowId(null)
    setNoteDraft('')
  }

  const handleSendReminders = () => {
    setReminderSentToast(true)
    setTimeout(() => setReminderSentToast(false), 3200)
  }

  const reasonDotColor = {
    'Vendor filed nil 3B': 'bg-[#1E3A8A]',
    'Vendor filed late': 'bg-[#2563EB]',
    'Not in GSTR-2B': 'bg-[#60A5FA]',
    'Our booking error': 'bg-[#CBD5E1]',
  }

  return (
    <NoticeDetailLayout activeTab="breakdown">
      {({ notice, dinMissing }) => (
        <div className="space-y-4">
          {/* Top Heading + Action Buttons */}
          <div className="pt-1">
            <h1 className="text-[22px] font-bold text-slate-900 tracking-tight">
              {summary.totalLakhs} explained by {summary.vendorCount} vendors
            </h1>
            <p className="text-[13px] text-slate-500 mt-0.5">
              {summary.invoiceCount} invoices · GSTIN {notice.gstin} · {notice.tax_period} · matched
              with GSTR-2A, 2B and vendor returns
            </p>
            <p className="text-[11.5px] text-slate-400 mt-1">
              Data as of: Purchase register synced 29 Nov 2026, 10:42 AM
            </p>

            <div className="flex flex-wrap items-center gap-2.5 mt-3.5">
              <button
                type="button"
                onClick={handleSendReminders}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[12.5px] font-medium shadow-2xs transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-slate-500" />
                <span>Send reminder to {summary.pendingVendorCount} vendors</span>
              </button>

              <button
                type="button"
                onClick={() => downloadReconciliationCsv(rows, `Annexure_A_${notice.gstin}.csv`)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[12.5px] font-medium shadow-2xs transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>Export reconciliation</span>
              </button>

              <button
                type="button"
                disabled={dinMissing}
                onClick={() => navigate(`/notice/${notice.id}/reply`)}
                title={dinMissing ? 'Verify DIN on CBIC before drafting reply' : undefined}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[13px] font-semibold shadow-xs transition-colors cursor-pointer disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed"
              >
                <span>Draft {notice.reply_form || 'ASMT-11'} reply</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {reminderSentToast && (
              <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-[12.5px] font-medium text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>
                  WhatsApp &amp; email GSTR-1/3B reminders queued for {summary.pendingVendorCount}{' '}
                  pending vendors ({summary.pendingLakhs}).
                </span>
              </div>
            )}
          </div>

          {/* 3 Action Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-2xs">
              <div className="text-[12.5px] font-medium text-slate-500">Defensible</div>
              <div className="text-[26px] font-bold text-slate-900 mt-1 tabular-nums">
                {summary.defensibleLakhs}
              </div>
              <div className="text-[12px] text-slate-400 mt-1">
                Vendor paid the tax · keep ITC and explain
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[12.5px] font-medium text-slate-500">Must reverse</div>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-500 text-[10.5px] font-medium">
                  estimate
                </span>
              </div>
              <div className="text-[26px] font-bold text-slate-900 mt-1 tabular-nums">
                {summary.reverseLakhs}
              </div>
              <div className="text-[12px] font-semibold text-slate-700 mt-1 tabular-nums">
                {summary.reverseLakhs} + ~{summary.estimatedInterestLakhs} interest (est.) ={' '}
                <span className="text-red-700">{summary.totalCashOutflowLakhs}</span>
              </div>
              <div className="text-[11.5px] text-slate-400 mt-0.5">
                Est. 18% p.a. u/s 50 interest ({summary.estimatedInterestFormatted}) · pay via DRC-03
              </div>
            </div>

            <div className="bg-[#FFFBEB] rounded-xl border border-[#FDE68A] px-5 py-4 shadow-2xs">
              <div className="text-[12.5px] font-medium text-amber-800">Pending vendor</div>
              <div className="text-[26px] font-bold text-amber-700 mt-1 tabular-nums">
                {summary.pendingLakhs}
              </div>
              <div className="text-[12px] text-amber-700/80 mt-1">
                {summary.pendingVendorCount} vendors yet to file · chase before{' '}
                {notice.deadline_short?.replace('2026', '').trim() || '4 Dec'}
              </div>
            </div>
          </div>

          {/* Reason Breakdown Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="text-[13px] font-semibold text-slate-800">
                Why the ITC doesn&apos;t match · click a reason to filter
              </div>
              {selectedReason && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedReason(null)
                    setPage(1)
                  }}
                  className="text-[12px] font-medium text-blue-600 hover:underline cursor-pointer"
                >
                  Clear filter
                </button>
              )}
            </div>

            {/* Segmented Bar */}
            <div className="h-2.5 w-full rounded-full overflow-hidden flex gap-0.5 bg-slate-100">
              {summary.byReason.map((item) => {
                const dim = selectedReason && selectedReason !== item.reason
                return (
                  <button
                    key={item.reason}
                    type="button"
                    onClick={() => handleToggleReason(item.reason)}
                    title={`${item.reason}: ${item.amountLakhs} (${item.percentage}%)`}
                    style={{
                      width: `${item.percentage}%`,
                      backgroundColor: item.barColor,
                    }}
                    className={`h-full transition-opacity cursor-pointer ${
                      dim ? 'opacity-30' : 'opacity-100'
                    }`}
                  />
                )
              })}
            </div>

            {/* 4 Clickable Reason Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {summary.byReason.map((item) => {
                const active = selectedReason === item.reason
                return (
                  <button
                    key={item.reason}
                    type="button"
                    onClick={() => handleToggleReason(item.reason)}
                    className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[#2563EB] bg-blue-50/50 ring-1 ring-[#2563EB]'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-[12px] font-medium text-slate-600">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: item.barColor }}
                      />
                      <span>{item.reason}</span>
                    </div>
                    <div className="text-[18px] font-bold text-slate-900 mt-1 tabular-nums">
                      {item.amountLakhs}
                    </div>
                    <div className="text-[11.5px] text-slate-400 mt-0.5">
                      {item.vendorCount} vendors · {item.percentage}%
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Reason × Action Matrix */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[13.5px] font-semibold text-slate-800">
                  Reason × Action matrix
                </h2>
                <p className="text-[11.5px] text-slate-400">
                  How each discrepancy reason splits across recommended actions · click any cell to filter
                </p>
              </div>
              <span className="text-[12px] font-semibold text-slate-700 tabular-nums">
                Total: {summary.totalLakhs} ({summary.totalFormatted})
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12.5px]">
                <thead>
                  <tr className="border-b border-slate-200 text-[11.5px] font-medium text-slate-400">
                    <th className="py-2 pr-3">Reason</th>
                    <th className="py-2 px-3 text-right">Recommended: Defend</th>
                    <th className="py-2 px-3 text-right">Recommended: Reverse</th>
                    <th className="py-2 px-3 text-right">Recommended: Chase vendor</th>
                    <th className="py-2 pl-3 text-right">Row total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {summary.matrix?.rows.map((mRow) => (
                    <tr key={mRow.reason} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3 font-medium text-slate-700">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-xs shrink-0 ${
                              reasonDotColor[mRow.reason] || 'bg-slate-400'
                            }`}
                          />
                          {mRow.reason}
                        </span>
                      </td>
                      {['Defend', 'Reverse ITC', 'Chase vendor'].map((act) => {
                        const val = mRow[act] || 0
                        const isCellActive =
                          selectedReason === mRow.reason && selectedAction === act
                        return (
                          <td key={act} className="py-2 px-3 text-right">
                            {val > 0 ? (
                              <button
                                type="button"
                                onClick={() => handleSelectMatrixCell(mRow.reason, act)}
                                className={`px-2 py-0.5 rounded font-medium cursor-pointer transition-colors ${
                                  isCellActive
                                    ? 'bg-[#2563EB] text-white'
                                    : 'text-slate-800 hover:bg-blue-50 hover:text-[#2563EB]'
                                }`}
                              >
                                {formatLakhs(val)}
                              </button>
                            ) : (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>
                        )
                      })}
                      <td className="py-2.5 pl-3 text-right font-semibold text-slate-900">
                        {formatLakhs(mRow.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-200 bg-slate-50/60 font-semibold text-slate-900 tabular-nums">
                    <td className="py-2.5 pr-3 text-[12px]">Column total</td>
                    <td className="py-2.5 px-3 text-right text-blue-700">
                      {formatLakhs(summary.matrix?.columnTotals.Defend)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-900">
                      {formatLakhs(summary.matrix?.columnTotals['Reverse ITC'])}
                    </td>
                    <td className="py-2.5 px-3 text-right text-amber-700">
                      {formatLakhs(summary.matrix?.columnTotals['Chase vendor'])}
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      {formatLakhs(summary.matrix?.columnTotals.total)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Invoice-wise Reconciliation Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[14px] font-semibold text-slate-900">
                  Invoice-wise reconciliation
                </h2>
                {selectedReason || selectedAction ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedReason(null)
                      setSelectedAction(null)
                      setPage(1)
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 text-[11.5px] font-medium cursor-pointer"
                  >
                    <span>
                      {[selectedReason, selectedAction && (ACTION_LABELS[selectedAction] || selectedAction)]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                    <X className="w-3 h-3" />
                  </button>
                ) : (
                  <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 text-[11.5px] font-medium">
                    All reasons
                  </span>
                )}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={tableSearch}
                  onChange={(e) => {
                    setTableSearch(e.target.value)
                    setPage(1)
                  }}
                  placeholder="Search vendor or invoice no."
                  className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-[12.5px] text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11.5px] font-medium text-slate-400">
                    <th className="py-3 pl-5 pr-3">Vendor</th>
                    <th className="py-3 px-3">Invoice</th>
                    <th className="py-3 px-3 text-right">ITC amount</th>
                    <th className="py-3 px-3">Reason</th>
                    <th className="py-3 px-3">Vendor filing status</th>
                    <th className="py-3 pl-3 pr-5">Recommended action &amp; why</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[12.5px]">
                  {visibleRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        No matching invoices found.
                      </td>
                    </tr>
                  ) : (
                    visibleRows.map((row) => {
                      const effectiveAction = row.effectiveAction || row.action
                      const isOverridden =
                        row.overrideAction && row.overrideAction !== row.action
                      const riskInfo = RISK_META[row.riskLevel] || RISK_META.Arguable
                      const selectStyle =
                        effectiveAction === 'Defend'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : effectiveAction === 'Chase vendor'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-white text-slate-700 border-slate-300'

                      return (
                        <tr key={row.id} className="hover:bg-slate-50/75 transition-colors align-top">
                          <td className="py-3.5 pl-5 pr-3 max-w-[180px]">
                            <div className="font-medium text-slate-800">{row.vendor}</div>
                            <div className="font-mono text-[11px] text-slate-400 mt-0.5">
                              {row.gstin}
                            </div>
                          </td>
                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <div className="font-medium text-slate-700">{row.invoiceNo}</div>
                            <div className="text-[11px] text-slate-400 mt-0.5">{row.date}</div>
                          </td>
                          <td className="py-3.5 px-3 text-right font-semibold text-slate-900 whitespace-nowrap tabular-nums">
                            {formatINR(row.itcAmount)}
                          </td>
                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5 text-slate-700">
                              <span
                                className={`w-2 h-2 rounded-xs shrink-0 ${
                                  reasonDotColor[row.reason] || 'bg-slate-400'
                                }`}
                              />
                              <span>{row.reason}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-3 text-slate-500 max-w-[185px]">
                            {row.filingStatus}
                          </td>
                          <td className="py-3.5 pl-3 pr-5 min-w-[290px]">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <select
                                aria-label={`Action for ${row.invoiceNo}`}
                                value={effectiveAction}
                                onChange={(e) =>
                                  setRowActionOverride(
                                    row.id,
                                    e.target.value,
                                    row.overrideNote || ''
                                  )
                                }
                                className={`px-2.5 py-1 rounded-md border text-[11.5px] font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${selectStyle}`}
                              >
                                <option value="Defend">
                                  {row.action === 'Defend'
                                    ? 'Recommended: Defend'
                                    : 'Override: Defend'}
                                </option>
                                <option value="Reverse ITC">
                                  {row.action === 'Reverse ITC'
                                    ? 'Recommended: Reverse'
                                    : 'Override: Reverse'}
                                </option>
                                <option value="Chase vendor">
                                  {row.action === 'Chase vendor'
                                    ? 'Recommended: Chase vendor'
                                    : 'Override: Chase vendor'}
                                </option>
                              </select>

                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${riskInfo.chipClass}`}
                              >
                                Risk: {riskInfo.label}
                              </span>

                              {isOverridden && (
                                <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 text-[10.5px] font-semibold">
                                  Overridden
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  setEditingNoteRowId(
                                    editingNoteRowId === row.id ? null : row.id
                                  )
                                  setNoteDraft(row.overrideNote || '')
                                }}
                                title="Add or edit override note"
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] text-slate-500 hover:text-[#2563EB] hover:bg-blue-50 cursor-pointer"
                              >
                                <MessageSquarePlus className="w-3 h-3" />
                                <span>{row.overrideNote ? 'Edit note' : 'Note'}</span>
                              </button>
                            </div>

                            {/* Deterministic WHY line */}
                            <div className="text-[11.5px] text-slate-600 mt-1.5 leading-snug">
                              {row.whyLine} · <span className="font-semibold">Risk: {riskInfo.label}</span>
                            </div>

                            {row.overrideNote && editingNoteRowId !== row.id && (
                              <div className="mt-1 text-[11px] text-purple-700 bg-purple-50/70 border border-purple-200/70 rounded px-2 py-0.5 inline-block">
                                Note: {row.overrideNote}
                              </div>
                            )}

                            {editingNoteRowId === row.id && (
                              <div className="mt-1.5 flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={noteDraft}
                                  onChange={(e) => setNoteDraft(e.target.value)}
                                  placeholder="Reason for override or team note..."
                                  className="flex-1 bg-white border border-slate-300 rounded px-2 py-1 text-[11.5px] focus:outline-none focus:ring-1 focus:ring-blue-500"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveNote(row)}
                                  className="px-2 py-1 rounded bg-[#2563EB] text-white text-[11px] font-semibold cursor-pointer"
                                >
                                  Save
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer matching Screen 3 + pagination controls */}
            <div className="px-5 py-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11.5px] text-slate-500 bg-white">
              <div className="flex flex-wrap items-center gap-3">
                <span>
                  Showing {visibleRows.length} of {filteredRows.length} invoices ·{' '}
                  {summary.vendorCount} vendors
                </span>
                {filteredRows.length > pageSize && (
                  <div className="flex items-center gap-1.5">
                    {!showAll && (
                      <>
                        <button
                          type="button"
                          disabled={safePage <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          className="px-2 py-0.5 rounded border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                        >
                          Prev
                        </button>
                        <span className="text-slate-400">
                          {safePage}/{totalPages}
                        </span>
                        <button
                          type="button"
                          disabled={safePage >= totalPages}
                          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                          className="px-2 py-0.5 rounded border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                        >
                          Next
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setShowAll((v) => !v)
                        setPage(1)
                      }}
                      className="text-blue-600 font-medium hover:underline cursor-pointer ml-1"
                    >
                      {showAll ? 'Show 10 per page' : `Show all ${filteredRows.length}`}
                    </button>
                  </div>
                )}
              </div>

              <div className="font-medium text-slate-600">
                Defensible <strong className="text-slate-900">{summary.defensibleLakhs}</strong>
                <span className="mx-2 text-slate-300">|</span>
                Must reverse <strong className="text-slate-900">{summary.reverseLakhs}</strong>
                <span className="mx-2 text-slate-300">|</span>
                Pending vendor <strong className="text-slate-900">{summary.pendingLakhs}</strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </NoticeDetailLayout>
  )
}
