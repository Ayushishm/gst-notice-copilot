import { useMemo, useState } from 'react'
import { CheckCircle2, Download, RefreshCw, Send } from 'lucide-react'
import { useNotices } from '../context/NoticesContext'
import { formatLakhs } from '../utils/reconcile'
import { downloadCsv } from '../utils/pdf'

export default function GstReturnsPage() {
  const { gstReturns, fileGstReturn, selectedGstin, searchQuery } = useNotices()
  const [typeFilter, setTypeFilter] = useState('All')
  const [periodFilter, setPeriodFilter] = useState('All')
  const [syncing, setSyncing] = useState(false)
  const [toast, setToast] = useState('')

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return gstReturns.filter((r) => {
      if (selectedGstin !== 'ALL' && r.gstin !== selectedGstin) return false
      if (typeFilter !== 'All' && r.returnType !== typeFilter) return false
      if (periodFilter !== 'All' && r.period !== periodFilter) return false
      if (!q) return true
      return (
        r.gstin.toLowerCase().includes(q) ||
        r.state.toLowerCase().includes(q) ||
        r.returnType.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q) ||
        (r.arn || '').toLowerCase().includes(q)
      )
    })
  }, [gstReturns, selectedGstin, typeFilter, periodFilter, searchQuery])

  const summary = useMemo(() => {
    const filed = filtered.filter((r) => r.status === 'Filed' || r.status === 'Generated').length
    const ready = filtered.filter((r) => r.status === 'Ready to file').length
    const pending = filtered.filter((r) => r.status === 'Pending' || r.status === 'Late').length
    const taxTotal = filtered.reduce((s, r) => s + Number(r.taxPayable || 0), 0)
    return { filed, ready, pending, taxTotal }
  }, [filtered])

  const handleSync = () => {
    setSyncing(true)
    setTimeout(() => {
      setSyncing(false)
      setToast('Synced return statuses from GSTN portal.')
      setTimeout(() => setToast(''), 2800)
    }, 600)
  }

  const handleFileReturn = (row) => {
    const arn = fileGstReturn(row.id)
    setToast(`${row.returnType} (${row.period}) for ${row.state} filed · ARN ${arn}`)
    setTimeout(() => setToast(''), 3500)
  }

  const handleExport = () => {
    downloadCsv(
      ['GSTIN', 'State', 'Return Type', 'Period', 'Due Date', 'Status', 'Taxable Turnover', 'Tax Payable', 'ITC Claimed', 'ARN'],
      filtered.map((r) => [
        r.gstin,
        r.state,
        r.returnType,
        r.period,
        r.dueDate,
        r.status,
        r.taxableTurnover,
        r.taxPayable,
        r.itcClaimed,
        r.arn || '',
      ]),
      'GST_Returns_Summary.csv'
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-slate-900 tracking-tight">GST Returns</h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Track and file GSTR-1, GSTR-2B, and GSTR-3B across all registrations
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[12.5px] font-medium shadow-2xs cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-blue-600 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Syncing…' : 'Sync GSTN'}</span>
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[12.5px] font-semibold shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-[12.5px] font-medium text-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-2xs">
          <div className="text-[12px] font-medium text-slate-500">Filed / Generated</div>
          <div className="text-[24px] font-bold text-emerald-700 mt-1 tabular-nums">{summary.filed}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-2xs">
          <div className="text-[12px] font-medium text-slate-500">Ready to file</div>
          <div className="text-[24px] font-bold text-[#2563EB] mt-1 tabular-nums">{summary.ready}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-2xs">
          <div className="text-[12px] font-medium text-slate-500">Pending / Late</div>
          <div className="text-[24px] font-bold text-amber-700 mt-1 tabular-nums">{summary.pending}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-2xs">
          <div className="text-[12px] font-medium text-slate-500">Total tax liability</div>
          <div className="text-[24px] font-bold text-slate-900 mt-1 tabular-nums">
            {formatLakhs(summary.taxTotal)}
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {['All', 'GSTR-1', 'GSTR-2B', 'GSTR-3B'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium cursor-pointer transition-colors ${
                  typeFilter === t
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-slate-50 text-slate-600 border border-slate-200/80 hover:bg-slate-100'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {['All', 'Nov 2026', 'Oct 2026'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriodFilter(p)}
                className={`px-2.5 py-1 rounded-md text-[12px] font-medium cursor-pointer ${
                  periodFilter === p
                    ? 'bg-blue-50 text-[#2563EB] border border-blue-200'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                {p === 'All' ? 'All periods' : p}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11.5px] font-medium text-slate-400">
                <th className="py-3 pl-5 pr-3">GSTIN / State</th>
                <th className="py-3 px-3">Return</th>
                <th className="py-3 px-3">Period</th>
                <th className="py-3 px-3">Turnover</th>
                <th className="py-3 px-3">Tax / ITC</th>
                <th className="py-3 px-3">Due Date</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 pl-3 pr-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    No returns match the current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => {
                  const canFile = r.status === 'Ready to file' || r.status === 'Pending'
                  const badgeStyle =
                    r.status === 'Filed' || r.status === 'Generated'
                      ? 'bg-emerald-50 text-emerald-700'
                      : r.status === 'Ready to file'
                      ? 'bg-blue-50 text-blue-700'
                      : r.status === 'Late'
                      ? 'bg-red-50 text-red-700'
                      : 'bg-amber-50 text-amber-700'

                  return (
                    <tr key={r.id} className="hover:bg-slate-50/85">
                      <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                        <div className="font-medium text-slate-800 text-[12.5px]">{r.gstin}</div>
                        <div className="text-[11.5px] text-slate-400">{r.state}</div>
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-slate-800">{r.returnType}</td>
                      <td className="py-3.5 px-3 text-slate-600">{r.period}</td>
                      <td className="py-3.5 px-3 tabular-nums text-slate-700">
                        {r.taxableTurnover > 0 ? formatLakhs(r.taxableTurnover) : '—'}
                      </td>
                      <td className="py-3.5 px-3 tabular-nums">
                        <div className="font-medium text-slate-800">
                          {r.taxPayable > 0 ? `${formatLakhs(r.taxPayable)} tax` : '—'}
                        </div>
                        {r.itcClaimed > 0 && (
                          <div className="text-[11.5px] text-slate-400">
                            ITC {formatLakhs(r.itcClaimed)}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-[12.5px] text-slate-600 whitespace-nowrap">
                        {r.dueDate}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-md text-[11.5px] font-medium ${badgeStyle}`}>
                          {r.status}
                        </span>
                        {r.arn && (
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {r.arn === 'Auto-drafted' ? 'Auto-drafted' : `ARN ${r.arn}`}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        {canFile ? (
                          <button
                            type="button"
                            onClick={() => handleFileReturn(r)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[12px] font-medium cursor-pointer"
                          >
                            <Send className="w-3 h-3" />
                            File now
                          </button>
                        ) : (
                          <span className="text-[12px] text-slate-400">
                            {r.filedDate ? `On ${r.filedDate}` : 'Completed'}
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
