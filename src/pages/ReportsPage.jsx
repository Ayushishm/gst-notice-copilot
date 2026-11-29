import { useMemo, useState } from 'react'
import { BarChart2, CheckCircle2, Download, FileSpreadsheet } from 'lucide-react'
import { useNotices } from '../context/NoticesContext'
import { COMPANY_GSTINS } from '../data/modulesData'
import { formatINR, formatLakhs } from '../utils/reconcile'
import { downloadCsv, downloadReconciliationCsv } from '../utils/pdf'

export default function ReportsPage() {
  const { notices, reconciliation, gstReturns, vendors } = useNotices()
  const [selectedReport, setSelectedReport] = useState('reconciliation')
  const [toast, setToast] = useState('')

  const reports = useMemo(
    () => [
      {
        id: 'reconciliation',
        title: 'ITC Mismatch & Annexure A Register',
        desc: `${reconciliation.summary.invoiceCount} reconciled invoices (${reconciliation.summary.totalFormatted}) with reason & action tags.`,
        rowsCount: reconciliation.rows.length,
        badge: 'ASMT-10 Ready',
      },
      {
        id: 'notices',
        title: 'Multi-GSTIN Notice Risk & Ageing Register',
        desc: `All ${notices.length} tracked notices across 5 GSTINs with DIN status, deadline, and owner.`,
        rowsCount: notices.length,
        badge: 'Executive',
      },
      {
        id: 'vendors',
        title: 'Vendor GSTR-1 / 3B Compliance Scorecard',
        desc: `${vendors.length} suppliers ranked by return filing status, tax paid, and reminder history.`,
        rowsCount: vendors.length,
        badge: 'Procurement',
      },
      {
        id: 'returns',
        title: 'GST Returns Filing & Liability Summary',
        desc: `${gstReturns.length} return filings across ${COMPANY_GSTINS.length} GSTINs with ARNs and ITC claimed.`,
        rowsCount: gstReturns.length,
        badge: 'Monthly',
      },
    ],
    [reconciliation, notices, vendors, gstReturns]
  )

  const handleDownload = (reportId) => {
    if (reportId === 'reconciliation') {
      downloadReconciliationCsv(reconciliation.rows, 'Report_ITC_Mismatch_Annexure_A.csv')
    } else if (reportId === 'notices') {
      downloadCsv(
        ['ID', 'GSTIN', 'State', 'Form', 'Tax Period', 'Amount (INR)', 'DIN Status', 'Deadline', 'Status', 'Owner'],
        notices.map((n) => [
          n.id,
          n.gstin,
          n.state,
          n.form,
          n.tax_period,
          n.amount,
          n.din_status,
          n.deadline_short || '',
          n.status,
          n.owner_name,
        ]),
        'Report_Notice_Risk_Register.csv'
      )
    } else if (reportId === 'vendors') {
      downloadCsv(
        ['Vendor Name', 'GSTIN', 'GSTR-1', 'GSTR-3B', 'Tax Paid', 'Reminders Sent', 'Status Label'],
        vendors.map((v) => [
          v.vendor_name,
          v.vendor_gstin,
          v.gstr1_status,
          v.gstr3b_status,
          v.tax_paid ? 'Yes' : 'No',
          v.reminders_sent || 0,
          v.status_label,
        ]),
        'Report_Vendor_Compliance.csv'
      )
    } else {
      downloadCsv(
        ['GSTIN', 'State', 'Return Type', 'Period', 'Due Date', 'Status', 'Tax Payable', 'ITC Claimed', 'ARN'],
        gstReturns.map((r) => [
          r.gstin,
          r.state,
          r.returnType,
          r.period,
          r.dueDate,
          r.status,
          r.taxPayable,
          r.itcClaimed,
          r.arn || '',
        ]),
        'Report_GST_Returns_Summary.csv'
      )
    }
    setToast('Report CSV downloaded.')
    setTimeout(() => setToast(''), 2500)
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-bold text-slate-900 tracking-tight">Reports</h1>
        <p className="text-[13px] text-slate-500 mt-0.5">
          Preview live compliance datasets and export audit-ready CSV schedules
        </p>
      </div>

      {toast && (
        <div className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-[12.5px] font-medium text-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      {/* 4 Report Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reports.map((rep) => {
          const active = selectedReport === rep.id
          return (
            <div
              key={rep.id}
              onClick={() => setSelectedReport(rep.id)}
              className={`bg-white rounded-xl border p-5 shadow-2xs transition-colors cursor-pointer flex flex-col justify-between gap-4 ${
                active ? 'border-[#2563EB] ring-2 ring-blue-500/10' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-[#2563EB]" />
                    <span className="text-[14px] font-semibold text-slate-900">{rep.title}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-medium">
                    {rep.badge}
                  </span>
                </div>
                <p className="text-[12.5px] text-slate-500 mt-1.5">{rep.desc}</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-[12px] text-slate-400">{rep.rowsCount} records</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleDownload(rep.id)
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[12px] font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download CSV
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Live Preview Panel */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-slate-500" />
            <span className="text-[13.5px] font-semibold text-slate-800">
              Live Preview · {reports.find((r) => r.id === selectedReport)?.title}
            </span>
          </div>
          <span className="text-[11.5px] text-slate-400">Showing first 8 rows</span>
        </div>

        <div className="overflow-x-auto">
          {selectedReport === 'reconciliation' && (
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="border-b border-slate-100 text-[11.5px] text-slate-400">
                  <th className="py-2.5 pl-5 pr-3">Vendor</th>
                  <th className="py-2.5 px-3">Invoice</th>
                  <th className="py-2.5 px-3">Reason</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reconciliation.rows.slice(0, 8).map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pl-5 pr-3 font-medium text-slate-800">{r.vendor}</td>
                    <td className="py-2.5 px-3 text-slate-600">{r.invoiceNo}</td>
                    <td className="py-2.5 px-3 text-slate-600">{r.reason}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums font-medium">{formatINR(r.itcAmount)}</td>
                    <td className="py-2.5 pl-3 pr-5 text-right text-slate-700">{r.action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {selectedReport === 'notices' && (
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="border-b border-slate-100 text-[11.5px] text-slate-400">
                  <th className="py-2.5 pl-5 pr-3">Form / State</th>
                  <th className="py-2.5 px-3">GSTIN</th>
                  <th className="py-2.5 px-3">Period</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {notices.slice(0, 8).map((n) => (
                  <tr key={n.id}>
                    <td className="py-2.5 pl-5 pr-3 font-medium text-slate-800">
                      {n.form} · {n.state}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{n.gstin}</td>
                    <td className="py-2.5 px-3 text-slate-600">{n.tax_period}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums font-medium">{n.amount_formatted}</td>
                    <td className="py-2.5 pl-3 pr-5 text-right text-slate-700">{n.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {selectedReport === 'vendors' && (
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="border-b border-slate-100 text-[11.5px] text-slate-400">
                  <th className="py-2.5 pl-5 pr-3">Vendor</th>
                  <th className="py-2.5 px-3">GSTIN</th>
                  <th className="py-2.5 px-3">GSTR-1</th>
                  <th className="py-2.5 px-3">GSTR-3B</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">Tax Paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vendors.slice(0, 8).map((v) => (
                  <tr key={v.vendor_gstin}>
                    <td className="py-2.5 pl-5 pr-3 font-medium text-slate-800">{v.vendor_name}</td>
                    <td className="py-2.5 px-3 text-slate-600">{v.vendor_gstin}</td>
                    <td className="py-2.5 px-3 text-slate-600">{v.gstr1_status}</td>
                    <td className="py-2.5 px-3 text-slate-600">{v.gstr3b_status}</td>
                    <td className="py-2.5 pl-3 pr-5 text-right">{v.tax_paid ? 'Yes' : 'No'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {selectedReport === 'returns' && (
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="border-b border-slate-100 text-[11.5px] text-slate-400">
                  <th className="py-2.5 pl-5 pr-3">GSTIN</th>
                  <th className="py-2.5 px-3">Return</th>
                  <th className="py-2.5 px-3">Period</th>
                  <th className="py-2.5 px-3 text-right">Tax Payable</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {gstReturns.slice(0, 8).map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pl-5 pr-3 font-medium text-slate-800">
                      {r.gstin} ({r.state})
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{r.returnType}</td>
                    <td className="py-2.5 px-3 text-slate-600">{r.period}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums font-medium">
                      {formatLakhs(r.taxPayable)}
                    </td>
                    <td className="py-2.5 pl-3 pr-5 text-right text-slate-700">{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
