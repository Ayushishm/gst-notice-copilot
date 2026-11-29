import { useMemo, useState } from 'react'
import { CheckCircle2, Clock, Download, Plus, Truck, X } from 'lucide-react'
import { useNotices } from '../context/NoticesContext'
import { COMPANY_GSTINS } from '../data/modulesData'
import { downloadCsv } from '../utils/pdf'

export default function EwayBillsPage() {
  const { ewayBills, createEwayBill, updateEwayBill, selectedGstin, searchQuery } = useNotices()
  const [statusFilter, setStatusFilter] = useState('All')
  const [showCreate, setShowCreate] = useState(false)
  const [editingPartB, setEditingPartB] = useState(null)
  const [vehicleInput, setVehicleInput] = useState('')
  const [toast, setToast] = useState('')

  const [form, setForm] = useState({
    gstin: selectedGstin !== 'ALL' ? selectedGstin : COMPANY_GSTINS[0].gstin,
    invoiceNo: '',
    recipient: '',
    goodsDesc: 'HSN 8708 · Auto Components',
    distanceKm: '120',
    vehicleNo: '',
    mode: 'Road',
  })

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return ewayBills.filter((e) => {
      if (selectedGstin !== 'ALL' && e.gstin !== selectedGstin) return false
      if (statusFilter !== 'All' && e.status !== statusFilter) return false
      if (!q) return true
      return (
        e.ewbNo.toLowerCase().includes(q) ||
        e.invoiceNo.toLowerCase().includes(q) ||
        e.recipient.toLowerCase().includes(q) ||
        e.vehicleNo.toLowerCase().includes(q) ||
        e.gstin.toLowerCase().includes(q)
      )
    })
  }, [ewayBills, selectedGstin, statusFilter, searchQuery])

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2800)
  }

  const handleCreate = (e) => {
    e.preventDefault()
    const created = createEwayBill({
      ...form,
      distanceKm: Number(form.distanceKm || 50),
      vehicleNo: form.vehicleNo.trim().toUpperCase(),
    })
    setShowCreate(false)
    setForm({
      gstin: selectedGstin !== 'ALL' ? selectedGstin : COMPANY_GSTINS[0].gstin,
      invoiceNo: '',
      recipient: '',
      goodsDesc: 'HSN 8708 · Auto Components',
      distanceKm: '120',
      vehicleNo: '',
      mode: 'Road',
    })
    showToast(`E-Way Bill ${created.ewbNo} generated.`)
  }

  const handleSavePartB = (e) => {
    e.preventDefault()
    if (!editingPartB) return
    updateEwayBill(editingPartB.id, {
      vehicleNo: vehicleInput.trim().toUpperCase(),
      status: 'Extended',
      validUpto: '01 Dec 2026, 11:59 PM',
    })
    showToast(`Updated Part-B & extended validity for EWB ${editingPartB.ewbNo}`)
    setEditingPartB(null)
  }

  const handleExport = () => {
    downloadCsv(
      ['EWB No', 'GSTIN', 'Invoice No', 'Recipient', 'Goods', 'Distance (km)', 'Vehicle No', 'Valid Upto', 'Status'],
      filtered.map((e) => [
        e.ewbNo,
        e.gstin,
        e.invoiceNo,
        e.recipient,
        e.goodsDesc,
        e.distanceKm,
        e.vehicleNo,
        e.validUpto,
        e.status,
      ]),
      'EWay_Bills_Register.csv'
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-slate-900 tracking-tight">E-way bills</h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Track consignments, update Part-B vehicle details, and extend validity before expiry
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[12.5px] font-medium shadow-2xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[12.5px] font-semibold shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Generate E-way bill</span>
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
          {['All', 'Active', 'Expiring Soon', 'Extended', 'Expired'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium cursor-pointer ${
                statusFilter === tab
                  ? 'bg-[#0F172A] text-white'
                  : 'bg-slate-50 text-slate-600 border border-slate-200/80 hover:bg-slate-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11.5px] font-medium text-slate-400">
                <th className="py-3 pl-5 pr-3">EWB No / Invoice</th>
                <th className="py-3 px-3">Recipient &amp; Goods</th>
                <th className="py-3 px-3">Vehicle / Distance</th>
                <th className="py-3 px-3">Valid Upto</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 pl-3 pr-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[12.5px]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    No E-way bills match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((ewb) => {
                  const badge =
                    ewb.status === 'Active'
                      ? 'bg-emerald-50 text-emerald-700'
                      : ewb.status === 'Expiring Soon'
                      ? 'bg-amber-50 text-amber-700'
                      : ewb.status === 'Extended'
                      ? 'bg-blue-50 text-blue-700'
                      : 'bg-red-50 text-red-700'

                  return (
                    <tr key={ewb.id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-800 font-mono">{ewb.ewbNo}</div>
                        <div className="text-[11.5px] text-slate-400">
                          {ewb.invoiceNo} · {ewb.gstin}
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-medium text-slate-800">{ewb.recipient}</div>
                        <div className="text-[11.5px] text-slate-400">{ewb.goodsDesc}</div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="font-medium text-slate-800">{ewb.vehicleNo}</div>
                        <div className="text-[11.5px] text-slate-400">
                          {ewb.mode} · {ewb.distanceKm} km
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">{ewb.validUpto}</td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-md text-[11.5px] font-medium ${badge}`}>
                          {ewb.status}
                        </span>
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        {ewb.status !== 'Expired' ? (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPartB(ewb)
                              setVehicleInput(ewb.vehicleNo)
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11.5px] font-medium cursor-pointer"
                          >
                            <Clock className="w-3 h-3 text-[#2563EB]" />
                            Update / Extend
                          </button>
                        ) : (
                          <span className="text-[11.5px] text-slate-400">Closed</span>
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

      {/* Create EWB Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h2 className="text-[15px] font-bold text-slate-900">Generate E-Way Bill</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-3 text-[13px]">
              <div>
                <label className="block text-[12px] font-medium text-slate-600 mb-1">Consignor GSTIN</label>
                <select
                  value={form.gstin}
                  onChange={(e) => setForm((f) => ({ ...f, gstin: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[12.5px]"
                >
                  {COMPANY_GSTINS.map((g) => (
                    <option key={g.gstin} value={g.gstin}>
                      {g.gstin} ({g.state})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-slate-600 mb-1">Invoice No</label>
                  <input
                    required
                    value={form.invoiceNo}
                    onChange={(e) => setForm((f) => ({ ...f, invoiceNo: e.target.value }))}
                    placeholder="VAL/MH/26-27/4421"
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[12.5px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-600 mb-1">Vehicle No</label>
                  <input
                    required
                    value={form.vehicleNo}
                    onChange={(e) => setForm((f) => ({ ...f, vehicleNo: e.target.value }))}
                    placeholder="MH14AB1234"
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[12.5px] uppercase"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-600 mb-1">Recipient Name</label>
                <input
                  required
                  value={form.recipient}
                  onChange={(e) => setForm((f) => ({ ...f, recipient: e.target.value }))}
                  placeholder="Tata Motors Ltd"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[12.5px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-slate-600 mb-1">Goods / HSN</label>
                  <input
                    required
                    value={form.goodsDesc}
                    onChange={(e) => setForm((f) => ({ ...f, goodsDesc: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[12.5px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-600 mb-1">Distance (km)</label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={form.distanceKm}
                    onChange={(e) => setForm((f) => ({ ...f, distanceKm: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[12.5px]"
                  />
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
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[12.5px] font-semibold cursor-pointer"
                >
                  <Truck className="w-3.5 h-3.5" />
                  Generate EWB
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Part-B Update Modal */}
      {editingPartB && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h2 className="text-[15px] font-bold text-slate-900">
                Update Part-B · {editingPartB.ewbNo}
              </h2>
              <button
                type="button"
                onClick={() => setEditingPartB(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSavePartB} className="p-5 space-y-3 text-[13px]">
              <div>
                <label className="block text-[12px] font-medium text-slate-600 mb-1">
                  New / Updated Vehicle No
                </label>
                <input
                  required
                  value={vehicleInput}
                  onChange={(e) => setVehicleInput(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[12.5px] uppercase"
                />
              </div>
              <p className="text-[12px] text-slate-500">
                Extends validity through <strong>01 Dec 2026, 11:59 PM</strong>.
              </p>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPartB(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 text-slate-600 text-[12.5px] font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[12.5px] font-semibold cursor-pointer"
                >
                  Save &amp; Extend
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
