import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, ExternalLink } from 'lucide-react'
import { useNotices } from '../context/NoticesContext'

export default function NoticeDetailLayout({ activeTab, children }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { notices } = useNotices()

  const notice = notices.find((n) => n.id === id) || notices[0]
  if (!notice) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
        <p className="text-slate-600">Notice not found.</p>
        <Link to="/" className="text-blue-600 font-medium text-sm mt-2 inline-block">
          Back to Notice Inbox
        </Link>
      </div>
    )
  }

  const hasVerifiedDin = Boolean(notice.din && notice.din_status === 'Verified')
  const hasPortalRef = Boolean(notice.reference_no && notice.reference_no !== 'Not found')
  const isPortalCommNoDin = !hasVerifiedDin && hasPortalRef
  const dinMissing = !hasVerifiedDin && !hasPortalRef

  const tabs = [
    { key: 'summary', label: '1. Summary', to: `/notice/${notice.id}` },
    { key: 'breakdown', label: '2. Mismatch breakdown', to: `/notice/${notice.id}/breakdown` },
    { key: 'reply', label: '3. Reply', to: `/notice/${notice.id}/reply` },
  ]

  const statusPillClass =
    notice.status === 'In review'
      ? 'bg-indigo-50 text-indigo-700'
      : notice.status === 'New'
      ? 'bg-blue-50 text-blue-700'
      : 'bg-slate-100 text-slate-600'

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-[12.5px] text-slate-500">
        <Link to="/" className="text-[#2563EB] hover:underline font-medium">
          Notice Inbox
        </Link>
        <span>/</span>
        {activeTab === 'summary' ? (
          <span className="text-slate-600">
            {notice.form} · {notice.state}
          </span>
        ) : (
          <>
            <Link to={`/notice/${notice.id}`} className="text-[#2563EB] hover:underline font-medium">
              {notice.form} · {notice.state}
            </Link>
            <span>/</span>
            <span className="text-slate-600">
              {activeTab === 'breakdown' ? 'Mismatch breakdown' : 'Reply'}
            </span>
          </>
        )}
      </nav>

      {/* Screen-specific Top Title Row */}
      {activeTab === 'summary' && (
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[21px] font-bold text-slate-900 tracking-tight">
              {notice.title}
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[12px] font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              {notice.deadline_label}
            </span>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-medium ${statusPillClass}`}
            >
              {notice.status}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-[12.5px] text-slate-600">
              Owner: <span className="font-semibold text-slate-800">{notice.owner_name}</span>
            </div>
            <button
              type="button"
              disabled={dinMissing}
              onClick={() => navigate(`/notice/${notice.id}/reply`)}
              title={dinMissing ? 'Verify DIN on CBIC before starting reply' : 'Start drafting reply'}
              className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[13px] font-semibold shadow-xs transition-colors cursor-pointer disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed"
            >
              Start reply
            </button>
          </div>
        </div>
      )}

      {activeTab === 'reply' && (
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[21px] font-bold text-slate-900 tracking-tight">
            {notice.reply_form || 'ASMT-11'} reply draft
          </h1>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[12px] font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            {notice.deadline_date.replace('Due ', 'Due ').replace('2026', '').trim()} · {notice.deadline_label}
          </span>
        </div>
      )}

      {/* Red warning banner when DIN is not found */}
      {dinMissing && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-start sm:items-center gap-2.5 text-red-800">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5 sm:mt-0" />
            <span className="text-[13px] font-semibold">
              This may not be a genuine notice – verify on the CBIC site before replying
            </span>
          </div>
          <a
            href="https://esanchar.cbic.gov.in/DIN/DINSearch"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-red-700 hover:underline shrink-0"
          >
            Verify on CBIC DIN Portal
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="border-b border-slate-200 flex items-center gap-6">
        {tabs.map((tab) => {
          const isActive = tab.key === activeTab
          return (
            <Link
              key={tab.key}
              to={tab.to}
              className={`pb-2.5 text-[13px] font-medium border-b-2 transition-colors ${
                isActive
                  ? 'border-[#2563EB] text-[#2563EB] font-semibold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}
            </Link>
          )
        })}
      </div>

      {children({ notice, dinMissing, hasVerifiedDin, isPortalCommNoDin })}
    </div>
  )
}
