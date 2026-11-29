import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Download, RefreshCw, Search, X } from 'lucide-react'
import { useNotices } from '../context/NoticesContext'
import { formatINR } from '../utils/reconcile'
import { downloadReconciliationCsv } from '../utils/pdf'

export default function ReconciliationPage() {
  const navigate = useNavigate()
  const { reconciliation, searchQuery, selectedGstin } = useNotices()
  const { rows, summary } = reconciliation

  const [reasonFilter, setReasonFilter] = useState(null)
  const [actionFilter, setActionFilter] = useState('All')
  const [localSearch, setLocalSearch] = useState('')
  const [page, setPage] = useState(1)
  const [rerunning, setRerunning] = useState(false)
  const [toast, setToast] = useState('')

  const pageSize = 12

  const filtered = useMemo(() => {
    const q = (localSearch || searchQuery).trim().toLowerCase()
    return rows.filter((r) => {
      if (reasonFilter && r.reason !== reasonFilter) return false
      if (actionFilter !== 'All' && r.action !== actionFilter) return false
      if (!q) return true
      return (
        r.vendor.toLowerCase().includes(q) ||
        r.gstin.toLowerCase().includes(q) ||
        r.invoiceNo.toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q) ||
        r.action.toLowerCase().includes(q)
      )
    })
  }, [rows, reasonFilter, actionFilter, localSearch, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const visibleRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  const handleRerun = () => {
    setRerunning(true)
    setTimeout(() => {
      setRerunning(false)
      setToast(`Matched ${summary.invoiceCount} purchase invoices against GSTR-2B (${summary.totalFormatted} variance).`)
      setTimeout(() => setToast(''), 3200)
    }, 550)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-slate-900 tracking-tight">
            Purchase Register vs GSTR-2B Reconciliation
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Active dataset: GSTIN 27AAKCV4821M1Z6 (Maharashtra) · FY 2024-25 · {summary.invoiceCount}{' '}
            mismatched invoices across {summary.vendorCount} vendors
            {selectedGstin !== 'ALL' && selectedGstin !== '27AAKCV4821M1Z6'
              ? ` (showing MH baseline dataset)`
              : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRerun}
            disabled={rerunning}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[12.5px] font-medium shadow-2xs cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-blue-600 ${rerunning ? 'animate-spin' : ''}`} />
            <span>{rerunning ? 'Matching…' : 'Re-run match'}</span>
          </button>
          <button
            type="button"
            onClick={() => downloadReconciliationCsv(filtered, 'Purchase_vs_2B_Reconciliation.csv')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[12.5px] font-medium shadow-2xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/notice/asmt10-mh-2425/breakdown')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[12.5px] font-semibold shadow-xs cursor-pointer"
          >
            <span>Open linked ASMT-10</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {toast && (
        <div className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-[12.5px] font-medium text-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-2xs">
          <div className="text-[12px] font-medium text-slate-500">Total Mismatch</div>
          <div className="text-[24px] font-bold text-slate-900 mt-1 tabular-nums">
            {summary.totalLakhs}
          </div>
          <div className="text-[11.5px] text-slate-400 mt-0.5">{summary.totalFormatted}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-2xs">
          <div className="text-[12px] font-medium text-slate-500">Defensible</div>
          <div className="text-[24px] font-bold text-emerald-700 mt-1 tabular-nums">
            {summary.defensibleLakhs}
          </div>
          <div className="text-[11.5px] text-slate-400 mt-0.5">Tax paid / late GSTR-1</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-2xs">
          <div className="text-[12px] font-medium text-slate-500">Reverse ITC</div>
          <div className="text-[24px] font-bold text-red-600 mt-1 tabular-nums">
            {summary.reverseLakhs}
          </div>
          <div className="text-[11.5px] text-slate-400 mt-0.5">Via DRC-03 with interest</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-2xs">
          <div className="text-[12px] font-medium text-slate-500">Chase Vendor</div>
          <div className="text-[24px] font-bold text-amber-700 mt-1 tabular-nums">
            {summary.pendingLakhs}
          </div>
          <div className="text-[11.5px] text-slate-400 mt-0.5">
            {summary.pendingVendorCount} pending suppliers
          </div>
        </div>
      </div>

      {/* Reason Filter Pills */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {summary.byReason.map((item) => {
              const active = reasonFilter === item.reason
              return (
                <button
                  key={item.reason}
                  type="button"
                  onClick={() => {
                    setPage(1)
                    setReasonFilter((prev) => (prev === item.reason ? null : item.reason))
                  }}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12px] font-medium border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${item.dotClass}`} />
                  <span>{item.reason}</span>
                  <span className={active ? 'text-slate-300' : 'text-slate-400'}>
                    {item.amountLakhs}
                  </span>
                </button>
              )
            })}
            {reasonFilter && (
              <button
                type="button"
                onClick={() => setReasonFilter(null)}
                className="inline-flex items-center gap-1 text-[12px] text-slate-500 hover:text-slate-800 px-2 py-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {['All', 'Defend', 'Reverse ITC', 'Chase vendor'].map((act) => (
              <button
                key={act}
                type="button"
                onClick={() => {
                  setPage(1)
                  setActionFilter(act)
                }}
                className={`px-2.5 py-1 rounded-md text-[12px] font-medium cursor-pointer ${
                  actionFilter === act
                    ? 'bg-blue-50 text-[#2563EB] border border-blue-200'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                {act}
              </button>
            ))}
          </div>
        </div>

        <div className="relative max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => {
              setPage(1)
              setLocalSearch(e.target.value)
            }}
            placeholder="Filter by vendor, GSTIN, invoice no..."
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-[12.5px] text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        {/* Table */}
        <div className="overflow-x-auto border-t border-slate-100 -mx-4 px-4 pt-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11.5px] font-medium text-slate-400">
                <th className="py-3 pr-3">Vendor / GSTIN</th>
                <th className="py-3 px-3">Invoice</th>
                <th className="py-3 px-3">Period</th>
                <th className="py-3 px-3 text-right">ITC Variance</th>
                <th className="py-3 px-3">Reason</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[12.5px]">
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No matching reconciliation rows.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/80">
                    <td className="py-3 pr-3">
                      <div className="font-medium text-slate-800">{row.vendor}</div>
                      <div className="text-[11px] text-slate-400">{row.gstin}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-slate-700">{row.invoiceNo}</div>
                      <div className="text-[11px] text-slate-400">{row.date}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{row.returnPeriod}</td>
                    <td className="py-3 px-3 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatINR(row.itcAmount)}
                    </td>
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{row.reason}</td>
                    <td className="py-3 px-3 text-slate-500 max-w-[230px] truncate" title={row.filingStatus}>
                      {row.filingStatus}
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-md text-[11.5px] font-medium ${
                          row.action === 'Defend'
                            ? 'bg-emerald-50 text-emerald-700'
                            : row.action === 'Reverse ITC'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {row.action}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[12px] text-slate-500">
          <span>
            Showing {visibleRows.length} of {filtered.length} invoices (page {safePage} of {totalPages})
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
