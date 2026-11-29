import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload, RefreshCw, Sparkles, Loader2 } from 'lucide-react'
import { useNotices } from '../context/NoticesContext'
import { formatLakhs } from '../utils/reconcile'
import { extractTextFromPdfSource } from '../utils/pdf'
import { extractNoticeViaApi, normalizeExtractedNotice } from '../utils/apiClient'

export default function NoticeInbox() {
  const navigate = useNavigate()
  const {
    notices,
    addNotice,
    selectedGstin,
    searchQuery,
    setUploadModalOpen,
  } = useNotices()

  const [statusFilter, setStatusFilter] = useState('All')
  const [tryingSample, setTryingSample] = useState(false)

  // Apply GSTIN and top search query filters first
  const scopedNotices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return notices.filter((n) => {
      if (selectedGstin !== 'ALL' && n.gstin !== selectedGstin) return false
      if (!q) return true
      return (
        n.gstin.toLowerCase().includes(q) ||
        n.state.toLowerCase().includes(q) ||
        n.form.toLowerCase().includes(q) ||
        n.subtitle.toLowerCase().includes(q) ||
        (n.din || '').toLowerCase().includes(q) ||
        n.owner_name.toLowerCase().includes(q) ||
        n.tax_period.toLowerCase().includes(q)
      )
    })
  }, [notices, selectedGstin, searchQuery])

  const counts = useMemo(() => {
    return {
      All: scopedNotices.length,
      New: scopedNotices.filter((n) => n.status === 'New').length,
      'In review': scopedNotices.filter((n) => n.status === 'In review').length,
      Replied: scopedNotices.filter((n) => n.status === 'Replied').length,
    }
  }, [scopedNotices])

  const filteredNotices = useMemo(() => {
    const base =
      statusFilter === 'All'
        ? scopedNotices
        : scopedNotices.filter((n) => n.status === statusFilter)

    // Sort by urgency: overdue open first, then soonest deadline, then closed/replied
    return [...base].sort((a, b) => {
      if (a.is_open !== b.is_open) return a.is_open ? -1 : 1
      const aDays = typeof a.days_left === 'number' ? a.days_left : 9999
      const bDays = typeof b.days_left === 'number' ? b.days_left : 9999
      return aDays - bDays
    })
  }, [scopedNotices, statusFilter])

  // KPI computations (matching Screen 1: 5 open, 3 due this week / 1 overdue, ₹85.1L)
  const kpis = useMemo(() => {
    const open = scopedNotices.filter((n) => n.is_open)
    const dueThisWeek = open.filter((n) => typeof n.days_left === 'number' && n.days_left <= 7)
    const overdue = open.filter((n) => typeof n.days_left === 'number' && n.days_left < 0)
    const totalRisk = open.reduce((sum, n) => sum + Number(n.amount || 0), 0)
    const nextUpcoming = open
      .filter((n) => typeof n.days_left === 'number' && n.days_left >= 0)
      .sort((a, b) => a.days_left - b.days_left)[0]

    return {
      openCount: open.length,
      dueThisWeekCount: dueThisWeek.length,
      overdueCount: overdue.length,
      totalRiskLakhs: formatLakhs(totalRisk),
      nextNoticeText: nextUpcoming
        ? `Next: ${nextUpcoming.form}, ${nextUpcoming.state} in ${nextUpcoming.days_left} days`
        : 'No upcoming deadlines this week',
    }
  }, [scopedNotices])

  const handleQuickTrySample = async () => {
    setTryingSample(true)
    try {
      const res = await fetch('/samples/asmt10_sample.pdf')
      const buffer = await res.arrayBuffer()
      const { text } = await extractTextFromPdfSource(buffer)
      const extracted = await extractNoticeViaApi({
        text,
        filename: 'ASMT-10_27AAKCV4821M1Z6_FY2024-25.pdf',
      })
      const created = normalizeExtractedNotice(extracted, {
        filename: 'ASMT-10_27AAKCV4821M1Z6_FY2024-25.pdf',
        pdfBufferUrl: '/samples/asmt10_sample.pdf',
      })
      addNotice(created)
      navigate(`/notice/${created.id}`)
    } catch (err) {
      console.error('Sample load failed:', err)
      setUploadModalOpen(true)
    } finally {
      setTryingSample(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-slate-900 tracking-tight">Notice Inbox</h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Every GST notice across your 5 GSTINs, in one place
          </p>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={tryingSample}
              onClick={handleQuickTrySample}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[12.5px] font-medium shadow-2xs transition-colors cursor-pointer disabled:opacity-60"
            >
              {tryingSample ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              )}
              Try sample
            </button>
            <button
              type="button"
              onClick={() => setUploadModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[13px] font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Upload notice
            </button>
          </div>
          <div className="flex items-center gap-1.5 text-[11.5px] text-slate-400">
            <RefreshCw className="w-3 h-3 text-blue-500" />
            <span>Auto-synced from GST portal incl. Additional Notices tab · 10:42 AM today</span>
          </div>
        </div>
      </div>

      {/* 3 KPI Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-2xs">
          <div className="text-[12.5px] font-medium text-slate-500">Open notices</div>
          <div className="text-[28px] font-bold text-slate-900 mt-1 leading-tight tabular-nums">
            {kpis.openCount}
          </div>
          <div className="text-[12px] text-slate-400 mt-1">2 new since Monday</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-2xs">
          <div className="text-[12.5px] font-medium text-slate-500">Due this week</div>
          <div className="flex items-center gap-2.5 mt-1">
            <span className="text-[28px] font-bold text-slate-900 leading-tight tabular-nums">
              {kpis.dueThisWeekCount}
            </span>
            {kpis.overdueCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-600 text-[11px] font-semibold">
                {kpis.overdueCount} overdue
              </span>
            )}
          </div>
          <div className="text-[12px] text-slate-400 mt-1">{kpis.nextNoticeText}</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-2xs">
          <div className="text-[12.5px] font-medium text-slate-500">Total amount at risk</div>
          <div className="text-[28px] font-bold text-slate-900 mt-1 leading-tight tabular-nums">
            {kpis.totalRiskLakhs}
          </div>
          <div className="text-[12px] text-slate-400 mt-1">
            Tax demanded across {kpis.openCount} open notices
          </div>
        </div>
      </div>

      {/* Notices Table Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        {/* Filter Pills */}
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center gap-2">
          {['All', 'New', 'In review', 'Replied'].map((tab) => {
            const active = statusFilter === tab
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-slate-50 text-slate-600 border border-slate-200/80 hover:bg-slate-100'
                }`}
              >
                <span>{tab}</span>
                <span className={active ? 'text-slate-300' : 'text-slate-400'}>
                  {counts[tab]}
                </span>
              </button>
            )
          })}
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11.5px] font-medium text-slate-400">
                <th className="py-3 pl-5 pr-3">GSTIN / State</th>
                <th className="py-3 px-3">Notice</th>
                <th className="py-3 px-3">Tax period</th>
                <th className="py-3 px-3">Amount</th>
                <th className="py-3 px-3">DIN</th>
                <th className="py-3 px-3">Deadline</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 pl-3 pr-5">Owner</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {filteredNotices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400 text-sm">
                    No notices match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredNotices.map((notice) => {
                  const isVerified = notice.din_status === 'Verified'
                  const hasPortalRef = Boolean(
                    notice.reference_no && notice.reference_no !== 'Not found'
                  )
                  const isOverdue =
                    notice.is_open &&
                    typeof notice.days_left === 'number' &&
                    notice.days_left < 0
                  const isAssignedToYou = notice.owner_name === 'Rohit Malhotra'

                  const deadlineTone =
                    notice.deadline_urgency === 'critical'
                      ? 'text-red-600'
                      : notice.deadline_urgency === 'warning'
                      ? 'text-amber-600'
                      : 'text-slate-500'
                  const dotTone =
                    notice.deadline_urgency === 'critical'
                      ? 'bg-red-500'
                      : notice.deadline_urgency === 'warning'
                      ? 'bg-amber-500'
                      : 'bg-slate-400'

                  const statusClass =
                    notice.status === 'In review'
                      ? 'bg-indigo-50 text-indigo-700'
                      : notice.status === 'New'
                      ? 'bg-blue-50 text-blue-700'
                      : 'bg-slate-100 text-slate-600'

                  return (
                    <tr
                      key={notice.id}
                      onClick={() => navigate(`/notice/${notice.id}`)}
                      className={`transition-colors cursor-pointer ${
                        isOverdue
                          ? 'bg-red-50/45 hover:bg-red-50/80'
                          : 'hover:bg-slate-50/85'
                      }`}
                    >
                      <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                        <div className="font-medium text-slate-800 text-[12.5px] tracking-tight">
                          {notice.gstin}
                        </div>
                        <div className="text-[11.5px] text-slate-400 mt-0.5">{notice.state}</div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#2563EB]">{notice.form}</span>
                          {isOverdue && isAssignedToYou && (
                            <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-200 text-[10.5px] font-semibold">
                              Overdue · assigned to you
                            </span>
                          )}
                        </div>
                        <div className="text-[11.5px] text-slate-500 mt-0.5">{notice.subtitle}</div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap text-slate-700 text-[12.5px]">
                        {notice.tax_period}
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap font-semibold text-slate-900 tabular-nums">
                        {notice.amount_formatted}
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {isVerified ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11.5px] font-medium">
                            Verified ✓
                          </span>
                        ) : hasPortalRef ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11.5px] font-medium">
                            Portal communication
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-red-50 text-red-700 text-[11.5px] font-medium">
                            Not found ⚠
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className={`flex items-center gap-1.5 text-[12px] font-medium ${deadlineTone}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${dotTone}`} />
                          <span>{notice.deadline_label}</span>
                        </div>
                        <div className="text-[11.5px] text-slate-400 mt-0.5">{notice.deadline_date}</div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11.5px] font-medium ${statusClass}`}
                        >
                          {notice.status}
                        </span>
                      </td>

                      <td className="py-3.5 pl-3 pr-5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 text-[10.5px] font-semibold flex items-center justify-center shrink-0">
                            {notice.owner_initials}
                          </span>
                          <span
                            className={`text-[12.5px] ${
                              notice.owner_name === 'Unassigned'
                                ? 'text-slate-400'
                                : 'text-slate-700'
                            }`}
                          >
                            {notice.owner_name}
                          </span>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-slate-100 text-[11.5px] text-slate-400 bg-white">
          Showing {filteredNotices.length} of {scopedNotices.length} notices · FY 2022-23 to FY 2026-27
        </div>
      </div>
    </div>
  )
}
