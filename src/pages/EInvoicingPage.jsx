import { useMemo, useState } from 'react'
import { CheckCircle2, Copy, Download, Plus, Receipt, X, XCircle } from 'lucide-react'
import { useNotices } from '../context/NoticesContext'
import { COMPANY_GSTINS } from '../data/modulesData'
import { formatINR } from '../utils/reconcile'
import { downloadCsv } from '../utils/pdf'

export default function EInvoicingPage() {
  const { eInvoices, generateIrn, cancelIrn, selectedGstin, searchQuery } = useNotices()
  const [statusFilter, setStatusFilter] = useState('All')
  const [showCreate, setShowCreate] = useState(false)
  const [toast, setToast] = useState('')
  const [form, setForm] = useState({
    sellerGstin: selectedGstin !== 'ALL' ? selectedGstin : COMPANY_GSTINS[0].gstin,
    invoiceNo: '',
    buyerName: '',
    buyerGstin: '',
    taxableValue: '',
    rate: '18',
  })

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return eInvoices.filter((inv) => {
      if (selectedGstin !== 'ALL' && inv.sellerGstin !== selectedGstin) return false
      if (statusFilter !== 'All' && inv.status !== statusFilter) return false
      if (!q) return true
      return (
        inv.invoiceNo.toLowerCase().includes(q) ||
        inv.buyerName.toLowerCase().includes(q) ||
        inv.buyerGstin.toLowerCase().includes(q) ||
        inv.sellerGstin.toLowerCase().includes(q) ||
        (inv.irn || '').toLowerCase().includes(q)
      )
    })
  }, [eInvoices, selectedGstin, statusFilter, searchQuery])

  const counts = useMemo(
    () => ({
      All: eInvoices.filter((i) => selectedGstin === 'ALL' || i.sellerGstin === selectedGstin).length,
      'IRN Generated': eInvoices.filter(
        (i) => (selectedGstin === 'ALL' || i.sellerGstin === selectedGstin) && i.status === 'IRN Generated'
      ).length,
      'Pending IRN': eInvoices.filter(
        (i) => (selectedGstin === 'ALL' || i.sellerGstin === selectedGstin) && i.status === 'Pending IRN'
      ).length,
      Cancelled: eInvoices.filter(
        (i) => (selectedGstin === 'ALL' || i.sellerGstin === selectedGstin) && i.status === 'Cancelled'
      ).length,
    }),
    [eInvoices, selectedGstin]
  )

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2800)
  }

  const handleCreateSubmit = (e) => {
    e.preventDefault()
    const taxable = Number(form.taxableValue || 0)
    const gstAmount = Math.round((taxable * Number(form.rate || 18)) / 100)
    generateIrn({
      sellerGstin: form.sellerGstin,
      invoiceNo: form.invoiceNo.trim(),
      buyerName: form.buyerName.trim(),
      buyerGstin: form.buyerGstin.trim().toUpperCase(),
      taxableValue: taxable,
      gstAmount,
    })
    setShowCreate(false)
    setForm({
      sellerGstin: selectedGstin !== 'ALL' ? selectedGstin : COMPANY_GSTINS[0].gstin,
      invoiceNo: '',
      buyerName: '',
      buyerGstin: '',
      taxableValue: '',
      rate: '18',
    })
    showToast(`IRN generated for ${form.invoiceNo.trim()}`)
  }

  const handleCopyIrn = async (irn) => {
    try {
      await navigator.clipboard.writeText(irn)
      showToast('IRN copied to clipboard.')
    } catch {
      showToast(`IRN: ${irn.slice(0, 18)}…`)
    }
  }

  const handleExport = () => {
    downloadCsv(
      ['Seller GSTIN', 'Invoice No', 'Date', 'Buyer Name', 'Buyer GSTIN', 'Taxable Value', 'GST Amount', 'IRN', 'Ack No', 'Status'],
      filtered.map((i) => [
        i.sellerGstin,
        i.invoiceNo,
        i.invoiceDate,
        i.buyerName,
        i.buyerGstin,
        i.taxableValue,
        i.gstAmount,
        i.irn || '',
        i.ackNo || '',
        i.status,
      ]),
      'E_Invoice_IRN_Register.csv'
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-slate-900 tracking-tight">E-invoicing (IRP)</h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Generate, verify, and cancel B2B IRNs synced with the NIC Invoice Registration Portal
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[12.5px] font-medium shadow-2xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export IRNs</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[12.5px] font-semibold shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Generate IRN</span>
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
          {['All', 'IRN Generated', 'Pending IRN', 'Cancelled'].map((tab) => {
            const active = statusFilter === tab
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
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
                <th className="py-3 pl-5 pr-3">Invoice</th>
                <th className="py-3 px-3">Buyer</th>
                <th className="py-3 px-3">Seller GSTIN</th>
                <th className="py-3 px-3 text-right">Taxable / GST</th>
                <th className="py-3 px-3">IRN</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 pl-3 pr-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[12.5px]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No e-invoices match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => {
                  const statusBadge =
                    inv.status === 'IRN Generated'
                      ? 'bg-emerald-50 text-emerald-700'
                      : inv.status === 'Pending IRN'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-slate-100 text-slate-500'

                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-800">{inv.invoiceNo}</div>
                        <div className="text-[11.5px] text-slate-400">{inv.invoiceDate}</div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-medium text-slate-800">{inv.buyerName}</div>
                        <div className="text-[11.5px] text-slate-400">{inv.buyerGstin}</div>
                      </td>
                      <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">{inv.sellerGstin}</td>
                      <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{formatINR(inv.taxableValue)}</div>
                        <div className="text-[11.5px] text-slate-400">+{formatINR(inv.gstAmount)} GST</div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {inv.irn ? (
                          <button
                            type="button"
                            onClick={() => handleCopyIrn(inv.irn)}
                            title="Copy full 64-char IRN"
                            className="inline-flex items-center gap-1 font-mono text-[11.5px] text-slate-600 hover:text-[#2563EB] cursor-pointer"
                          >
                            <span>{inv.irn.slice(0, 12)}…{inv.irn.slice(-6)}</span>
                            <Copy className="w-3 h-3" />
                          </button>
                        ) : (
                          <span className="text-slate-400 text-[11.5px]">Not generated</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-md text-[11.5px] font-medium ${statusBadge}`}>
                          {inv.status}
                        </span>
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        {inv.status === 'Pending IRN' && (
                          <button
                            type="button"
                            onClick={() => {
                              generateIrn({ id: inv.id })
                              showToast(`IRN generated for ${inv.invoiceNo}`)
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#2563EB] hover:bg-blue-700 text-white text-[11.5px] font-medium cursor-pointer"
                          >
                            <Receipt className="w-3 h-3" />
                            Generate IRN
                          </button>
                        )}
                        {inv.status === 'IRN Generated' && (
                          <button
                            type="button"
                            onClick={() => {
                              cancelIrn(inv.id)
                              showToast(`IRN cancelled for ${inv.invoiceNo}`)
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 hover:bg-red-50 hover:text-red-600 text-slate-600 text-[11.5px] font-medium cursor-pointer"
                          >
                            <XCircle className="w-3 h-3" />
                            Cancel
                          </button>
                        )}
                        {inv.status === 'Cancelled' && (
                          <span className="text-[11.5px] text-slate-400">—</span>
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

      {/* Create IRN Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h2 className="text-[15px] font-bold text-slate-900">Generate New E-Invoice IRN</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="p-5 space-y-3.5 text-[13px]">
              <div>
                <label className="block text-[12px] font-medium text-slate-600 mb-1">Seller GSTIN</label>
                <select
                  value={form.sellerGstin}
                  onChange={(e) => setForm((f) => ({ ...f, sellerGstin: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[12.5px]"
                >
                  {COMPANY_GSTINS.map((g) => (
                    <option key={g.gstin} value={g.gstin}>
                      {g.gstin} ({g.state})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-600 mb-1">Invoice Number</label>
                <input
                  required
                  value={form.invoiceNo}
                  onChange={(e) => setForm((f) => ({ ...f, invoiceNo: e.target.value }))}
                  placeholder="VAL/MH/26-27/4420"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[12.5px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-slate-600 mb-1">Buyer Name</label>
                  <input
                    required
                    value={form.buyerName}
                    onChange={(e) => setForm((f) => ({ ...f, buyerName: e.target.value }))}
                    placeholder="Bajaj Auto Ltd"
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[12.5px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-600 mb-1">Buyer GSTIN</label>
                  <input
                    required
                    minLength={15}
                    maxLength={15}
                    value={form.buyerGstin}
                    onChange={(e) => setForm((f) => ({ ...f, buyerGstin: e.target.value }))}
                    placeholder="27AAACB1234F1Z5"
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[12.5px] uppercase"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-slate-600 mb-1">Taxable Value (₹)</label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={form.taxableValue}
                    onChange={(e) => setForm((f) => ({ ...f, taxableValue: e.target.value }))}
                    placeholder="500000"
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[12.5px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-600 mb-1">GST Rate (%)</label>
                  <select
                    value={form.rate}
                    onChange={(e) => setForm((f) => ({ ...f, rate: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[12.5px]"
                  >
                    <option value="18">18%</option>
                    <option value="12">12%</option>
                    <option value="28">28%</option>
                    <option value="5">5%</option>
                  </select>
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 text-slate-600 text-[12.5px] font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[12.5px] font-semibold cursor-pointer"
                >
                  Submit to IRP
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
