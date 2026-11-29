import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Receipt,
  Sparkles,
  Truck,
  Users,
} from 'lucide-react'
import { useNotices } from '../context/NoticesContext'
import { COMPANY_GSTINS } from '../data/modulesData'
import { formatLakhs } from '../utils/reconcile'

export default function DashboardPage() {
  const navigate = useNavigate()
  const {
    notices,
    selectedGstin,
    setSelectedGstin,
    reconciliation,
    gstReturns,
    eInvoices,
    ewayBills,
    vendors,
    setUploadModalOpen,
  } = useNotices()

  const scopedNotices = useMemo(
    () => notices.filter((n) => selectedGstin === 'ALL' || n.gstin === selectedGstin),
    [notices, selectedGstin]
  )

  const scopedReturns = useMemo(
    () => gstReturns.filter((r) => selectedGstin === 'ALL' || r.gstin === selectedGstin),
    [gstReturns, selectedGstin]
  )

  const metrics = useMemo(() => {
    const openNotices = scopedNotices.filter((n) => n.is_open)
    const noticeRisk = openNotices.reduce((sum, n) => sum + Number(n.amount || 0), 0)
    const filedCount = scopedReturns.filter(
      (r) => r.status === 'Filed' || r.status === 'Generated'
    ).length
    const pendingReturns = scopedReturns.filter(
      (r) => r.status === 'Pending' || r.status === 'Ready to file'
    ).length
    const pendingIrns = eInvoices.filter(
      (e) =>
        (selectedGstin === 'ALL' || e.sellerGstin === selectedGstin) &&
        e.status === 'Pending IRN'
    ).length
    const expiringEwbs = ewayBills.filter(
      (e) =>
        (selectedGstin === 'ALL' || e.gstin === selectedGstin) &&
        (e.status === 'Expiring Soon' || e.status === 'Expired')
    ).length
    const riskyVendors = vendors.filter((v) => !v.tax_paid).length

    return {
      openNoticeCount: openNotices.length,
      noticeRiskLakhs: formatLakhs(noticeRisk),
      filedCount,
      totalReturns: scopedReturns.length,
      pendingReturns,
      pendingIrns,
      expiringEwbs,
      riskyVendors,
    }
  }, [scopedNotices, scopedReturns, eInvoices, ewayBills, vendors, selectedGstin])

  const gstinMatrix = useMemo(() => {
    return COMPANY_GSTINS.filter(
      (g) => selectedGstin === 'ALL' || g.gstin === selectedGstin
    ).map((g) => {
      const openCount = notices.filter((n) => n.gstin === g.gstin && n.is_open).length
      const riskAmount = notices
        .filter((n) => n.gstin === g.gstin && n.is_open)
        .reduce((s, n) => s + Number(n.amount || 0), 0)
      const novGstr1 = gstReturns.find(
        (r) => r.gstin === g.gstin && r.returnType === 'GSTR-1' && r.period === 'Nov 2026'
      )
      const octGstr3b = gstReturns.find(
        (r) => r.gstin === g.gstin && r.returnType === 'GSTR-3B' && r.period === 'Oct 2026'
      )
      return {
        ...g,
        openCount,
        riskAmount,
        novGstr1Status: novGstr1?.status || 'Pending',
        octGstr3bStatus: octGstr3b?.status || 'Filed',
      }
    })
  }, [notices, gstReturns, selectedGstin])

  const priorityNotices = useMemo(() => {
    return [...scopedNotices]
      .filter((n) => n.is_open)
      .sort((a, b) => (a.days_left ?? 999) - (b.days_left ?? 999))
      .slice(0, 4)
  }, [scopedNotices])

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-slate-900 tracking-tight">
            Compliance Dashboard
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Live GST health across Vardhan Autotech Ltd ·{' '}
            {selectedGstin === 'ALL' ? 'All 5 GSTINs' : selectedGstin}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/reconciliation')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[12.5px] font-medium shadow-2xs cursor-pointer"
          >
            <span>Open Reconciliation</span>
          </button>
          <button
            type="button"
            onClick={() => setUploadModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[13px] font-semibold shadow-xs cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Upload Notice</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="text-left bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-2xs hover:border-blue-300 transition-colors cursor-pointer"
        >
          <div className="text-[12.5px] font-medium text-slate-500">Notice exposure</div>
          <div className="text-[26px] font-bold text-slate-900 mt-1 tabular-nums">
            {metrics.noticeRiskLakhs}
          </div>
          <div className="text-[12px] text-slate-400 mt-1">
            {metrics.openNoticeCount} open notices · click to view inbox
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/reconciliation')}
          className="text-left bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-2xs hover:border-blue-300 transition-colors cursor-pointer"
        >
          <div className="text-[12.5px] font-medium text-slate-500">FY 24-25 ITC mismatch</div>
          <div className="text-[26px] font-bold text-slate-900 mt-1 tabular-nums">
            {reconciliation.summary.totalLakhs}
          </div>
          <div className="text-[12px] text-emerald-700 mt-1 font-medium">
            {reconciliation.summary.defensibleLakhs} defensible ·{' '}
            {reconciliation.summary.pendingVendorCount} vendors pending
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/returns')}
          className="text-left bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-2xs hover:border-blue-300 transition-colors cursor-pointer"
        >
          <div className="text-[12.5px] font-medium text-slate-500">GST Returns</div>
          <div className="text-[26px] font-bold text-slate-900 mt-1 tabular-nums">
            {metrics.filedCount}/{metrics.totalReturns}
          </div>
          <div className="text-[12px] text-slate-400 mt-1">
            {metrics.pendingReturns} returns due in Dec 2026
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/vendors')}
          className="text-left bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-2xs hover:border-blue-300 transition-colors cursor-pointer"
        >
          <div className="text-[12.5px] font-medium text-slate-500">High-risk suppliers</div>
          <div className="text-[26px] font-bold text-amber-700 mt-1 tabular-nums">
            {metrics.riskyVendors}
          </div>
          <div className="text-[12px] text-slate-400 mt-1">
            Out of {vendors.length} tracked vendors
          </div>
        </button>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* GSTIN Compliance Matrix */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-[14px] font-semibold text-slate-900">
                Multi-GSTIN Compliance Status
              </h2>
              <p className="text-[12px] text-slate-400">
                Click any GSTIN to scope the workspace to that registration
              </p>
            </div>
            {selectedGstin !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedGstin('ALL')}
                className="text-[12px] font-medium text-[#2563EB] hover:underline cursor-pointer"
              >
                Show all 5 GSTINs
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11.5px] font-medium text-slate-400">
                  <th className="py-3 pl-5 pr-3">GSTIN / Plant</th>
                  <th className="py-3 px-3">GSTR-1 (Nov)</th>
                  <th className="py-3 px-3">GSTR-3B (Oct)</th>
                  <th className="py-3 px-3">Open Notices</th>
                  <th className="py-3 pl-3 pr-5 text-right">Exposure</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {gstinMatrix.map((row) => (
                  <tr
                    key={row.gstin}
                    onClick={() => setSelectedGstin(row.gstin)}
                    className="hover:bg-slate-50/85 transition-colors cursor-pointer"
                  >
                    <td className="py-3 pl-5 pr-3">
                      <div className="font-medium text-slate-800 text-[12.5px]">{row.gstin}</div>
                      <div className="text-[11.5px] text-slate-400">
                        {row.state} · {row.plant}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <StatusPill status={row.novGstr1Status} />
                    </td>
                    <td className="py-3 px-3">
                      <StatusPill status={row.octGstr3bStatus} />
                    </td>
                    <td className="py-3 px-3 text-[12.5px] font-medium text-slate-700 tabular-nums">
                      {row.openCount} open
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right font-semibold text-slate-900 tabular-nums">
                      {formatLakhs(row.riskAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Urgent Action Queue & Operations */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[14px] font-semibold text-slate-900">Priority Deadlines</h2>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="text-[12px] font-medium text-[#2563EB] hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>
            <div className="space-y-2.5">
              {priorityNotices.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => navigate(`/notice/${n.id}`)}
                  className="w-full text-left p-3 rounded-lg border border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/30 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-semibold text-[#2563EB]">
                      {n.form} · {n.state}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        n.deadline_urgency === 'critical'
                          ? 'bg-red-50 text-red-600'
                          : n.deadline_urgency === 'warning'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {n.deadline_label}
                    </span>
                  </div>
                  <div className="text-[12px] text-slate-500 mt-1 flex items-center justify-between">
                    <span>{n.amount_formatted}</span>
                    <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                      Open <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-2.5">
            <h2 className="text-[14px] font-semibold text-slate-900">Daily Operations</h2>
            <QuickOpRow
              icon={Receipt}
              label="E-invoicing queue"
              detail={`${metrics.pendingIrns} invoices pending IRN`}
              onClick={() => navigate('/e-invoicing')}
            />
            <QuickOpRow
              icon={Truck}
              label="E-way bills"
              detail={`${metrics.expiringEwbs} expiring / expired`}
              onClick={() => navigate('/e-way-bills')}
            />
            <QuickOpRow
              icon={FileText}
              label="GST Returns"
              detail={`${metrics.pendingReturns} upcoming filings`}
              onClick={() => navigate('/returns')}
            />
            <QuickOpRow
              icon={Users}
              label="Vendor chase"
              detail={`${reconciliation.summary.pendingVendorCount} suppliers awaiting reply`}
              onClick={() => navigate('/vendors')}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

function StatusPill({ status }) {
  const isGood = status === 'Filed' || status === 'Generated'
  const isWarn = status === 'Ready to file' || status === 'Pending'
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11.5px] font-medium ${
        isGood
          ? 'bg-emerald-50 text-emerald-700'
          : isWarn
          ? 'bg-amber-50 text-amber-700'
          : 'bg-red-50 text-red-700'
      }`}
    >
      {isGood ? (
        <CheckCircle2 className="w-3 h-3" />
      ) : (
        <AlertTriangle className="w-3 h-3" />
      )}
      {status}
    </span>
  )
}

function QuickOpRow({ icon: Icon, label, detail, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors text-left cursor-pointer"
    >
      <div className="flex items-center gap-2.5">
        <Icon className="w-4 h-4 text-[#2563EB]" />
        <div>
          <div className="text-[12.5px] font-medium text-slate-800">{label}</div>
          <div className="text-[11.5px] text-slate-500">{detail}</div>
        </div>
      </div>
      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
    </button>
  )
}
