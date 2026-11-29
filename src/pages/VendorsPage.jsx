import { useMemo, useState } from 'react'
import { CheckCircle2, Download, Send, X } from 'lucide-react'
import { useNotices } from '../context/NoticesContext'
import { formatINR, formatLakhs } from '../utils/reconcile'
import { downloadCsv } from '../utils/pdf'

export default function VendorsPage() {
  const { vendors, reconciliation, sendVendorReminders, searchQuery } = useNotices()
  const [filter, setFilter] = useState('All')
  const [selectedVendor, setSelectedVendor] = useState(null)
  const [toast, setToast] = useState('')

  // Enrich each vendor with invoice count & exposure from reconciliation
  const enrichedVendors = useMemo(() => {
    const byGstin = new Map()
    for (const row of reconciliation.rows) {
      const entry = byGstin.get(row.gstin) || {
        invoices: [],
        totalItc: 0,
        actions: new Set(),
      }
      entry.invoices.push(row)
      entry.totalItc += row.itcAmount
      entry.actions.add(row.action)
      byGstin.set(row.gstin, entry)
    }

    return vendors.map((v) => {
      const stats = byGstin.get(v.vendor_gstin) || {
        invoices: [],
        totalItc: 0,
        actions: new Set(),
      }
      let tier = 'Compliant'
      if (v.gstr3b_status === 'NIL') tier = 'Nil 3B'
      else if (v.gstr1_status === 'NOT_FILED') tier = 'Non-Filer'
      else if (v.gstr1_status === 'FILED_LATE') tier = 'Late Filer'

      return {
        ...v,
        tier,
        invoiceCount: stats.invoices.length,
        totalItc: stats.totalItc,
        invoices: stats.invoices,
        needsChase: stats.actions.has('Chase vendor'),
      }
    })
  }, [vendors, reconciliation.rows])

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return enrichedVendors.filter((v) => {
      if (filter === 'Chase Pending' && !v.needsChase) return false
      if (filter !== 'All' && filter !== 'Chase Pending' && v.tier !== filter) return false
      if (!q) return true
      return (
        v.vendor_name.toLowerCase().includes(q) ||
        v.vendor_gstin.toLowerCase().includes(q) ||
        v.status_label.toLowerCase().includes(q)
      )
    })
  }, [enrichedVendors, filter, searchQuery])

  const counts = useMemo(
    () => ({
      All: enrichedVendors.length,
      'Chase Pending': enrichedVendors.filter((v) => v.needsChase).length,
      'Nil 3B': enrichedVendors.filter((v) => v.tier === 'Nil 3B').length,
      'Late Filer': enrichedVendors.filter((v) => v.tier === 'Late Filer').length,
      'Non-Filer': enrichedVendors.filter((v) => v.tier === 'Non-Filer').length,
    }),
    [enrichedVendors]
  )

  const handleChase = (gstins, label) => {
    sendVendorReminders(gstins)
    setToast(`Sent WhatsApp & email GSTR-1/3B reminder to ${label}.`)
    setTimeout(() => setToast(''), 3000)
  }

  const handleExport = () => {
    downloadCsv(
      ['Vendor Name', 'GSTIN', 'Tier', 'GSTR-1 Status', 'GSTR-3B Status', 'Tax Paid', 'Invoices', 'ITC Exposure (INR)', 'Reminders Sent', 'Details'],
      filtered.map((v) => [
        v.vendor_name,
        v.vendor_gstin,
        v.tier,
        v.gstr1_status,
        v.gstr3b_status,
        v.tax_paid ? 'Yes' : 'No',
        v.invoiceCount,
        v.totalItc,
        v.reminders_sent || 0,
        v.status_label,
      ]),
      'Vendor_Compliance_Scorecard.csv'
    )
  }

  const chaseList = enrichedVendors.filter((v) => v.needsChase).map((v) => v.vendor_gstin)

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-slate-900 tracking-tight">Vendors</h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            {vendors.length} suppliers linked to FY 2024-25 purchase register &amp; GSTR-1/3B compliance
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[12.5px] font-medium shadow-2xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Scorecard</span>
          </button>
          <button
            type="button"
            onClick={() => handleChase(chaseList, `${chaseList.length} pending vendors`)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[12.5px] font-semibold shadow-xs cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Chase {chaseList.length} pending</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-[12.5px] font-medium text-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center gap-2">
          {['All', 'Chase Pending', 'Nil 3B', 'Late Filer', 'Non-Filer'].map((tab) => {
            const active = filter === tab
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium cursor-pointer ${
                  active
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-slate-50 text-slate-600 border border-slate-200/80 hover:bg-slate-100'
                }`}
              >
                <span>{tab}</span>
                <span className={active ? 'text-slate-300' : 'text-slate-400'}>{counts[tab]}</span>
              </button>
            )
          })}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11.5px] font-medium text-slate-400">
                <th className="py-3 pl-5 pr-3">Vendor / GSTIN</th>
                <th className="py-3 px-3">Compliance Tier</th>
                <th className="py-3 px-3">Filing Status</th>
                <th className="py-3 px-3 text-right">Invoices</th>
                <th className="py-3 px-3 text-right">ITC Exposure</th>
                <th className="py-3 px-3 text-center">Reminders</th>
                <th className="py-3 pl-3 pr-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[12.5px]">
              {filtered.map((v) => (
                <tr
                  key={v.vendor_gstin}
                  onClick={() => setSelectedVendor(v)}
                  className="hover:bg-slate-50/85 cursor-pointer"
                >
                  <td className="py-3 pl-5 pr-3">
                    <div className="font-medium text-slate-800">{v.vendor_name}</div>
                    <div className="text-[11px] text-slate-400">{v.vendor_gstin}</div>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-md text-[11.5px] font-medium ${
                        v.tier === 'Compliant'
                          ? 'bg-emerald-50 text-emerald-700'
                          : v.tier === 'Late Filer'
                          ? 'bg-blue-50 text-blue-700'
                          : v.tier === 'Nil 3B'
                          ? 'bg-red-50 text-red-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {v.tier}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-slate-600 max-w-[260px] truncate" title={v.status_label}>
                    {v.status_label}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums text-slate-700">{v.invoiceCount}</td>
                  <td className="py-3 px-3 text-right tabular-nums font-semibold text-slate-900">
                    {formatLakhs(v.totalItc)}
                  </td>
                  <td className="py-3 px-3 text-center tabular-nums text-slate-600">
                    {v.reminders_sent || 0}
                  </td>
                  <td
                    className="py-3 pl-3 pr-5 text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => handleChase([v.vendor_gstin], v.vendor_name)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 hover:bg-blue-50 hover:text-[#2563EB] text-slate-700 text-[11.5px] font-medium cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
                      Remind
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Vendor Detail Modal */}
      {selectedVendor && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-xl overflow-hidden">
            <div className="flex items-start justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <h2 className="text-[15.5px] font-bold text-slate-900">{selectedVendor.vendor_name}</h2>
                <p className="text-[12px] text-slate-500 mt-0.5">
                  GSTIN {selectedVendor.vendor_gstin} · {selectedVendor.status_label}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedVendor(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-3 text-[12px]">
                <div className="bg-slate-50 rounded-lg p-3">
                  <div className="text-slate-400">GSTR-1</div>
                  <div className="font-semibold text-slate-800 mt-0.5">{selectedVendor.gstr1_status}</div>
                </div>
                <div className="bg-slate-50 rounded-lg p-3">
                  <div className="text-slate-400">GSTR-3B</div>
                  <div className="font-semibold text-slate-800 mt-0.5">{selectedVendor.gstr3b_status}</div>
                </div>
                <div className="bg-slate-50 rounded-lg p-3">
                  <div className="text-slate-400">Tax Paid</div>
                  <div className="font-semibold text-slate-800 mt-0.5">
                    {selectedVendor.tax_paid ? 'Yes' : 'No / Pending'}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[12.5px] font-semibold text-slate-800 mb-2">
                  Linked Invoices ({selectedVendor.invoices.length})
                </div>
                <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 text-[12px]">
                  {selectedVendor.invoices.map((inv) => (
                    <div key={inv.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-medium text-slate-800">{inv.invoiceNo}</div>
                        <div className="text-[11px] text-slate-400">
                          {inv.date} · {inv.returnPeriod} · {inv.reason}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-slate-900 tabular-nums">
                          {formatINR(inv.itcAmount)}
                        </div>
                        <div className="text-[11px] text-slate-500">{inv.action}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    handleChase([selectedVendor.vendor_gstin], selectedVendor.vendor_name)
                    setSelectedVendor(null)
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[12.5px] font-semibold cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Send Filing Reminder
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
