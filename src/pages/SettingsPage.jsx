import { useState } from 'react'
import { CheckCircle2, RotateCcw, Save } from 'lucide-react'
import { useNotices } from '../context/NoticesContext'
import { COMPANY_GSTINS } from '../data/modulesData'

export default function SettingsPage() {
  const { settings, updateSettings, resetDemoState } = useNotices()
  const [draft, setDraft] = useState(settings)
  const [toast, setToast] = useState('')

  const handleSave = (e) => {
    e.preventDefault()
    updateSettings(draft)
    setToast('Settings saved to browser storage.')
    setTimeout(() => setToast(''), 2600)
  }

  const handleReset = () => {
    resetDemoState()
    setDraft((prev) => ({
      ...prev,
      autoSyncNotices: true,
      autoSyncInterval: 'Every 4 hours',
      autoVerifyDin: true,
      defaultOwner: 'Priya Nair',
      deadlineAlertDays: 7,
      whatsappReminders: true,
      emailReminders: true,
    }))
    setToast('Local preferences, checklists, and feedback state reset.')
    setTimeout(() => setToast(''), 2800)
  }

  const toggleGstinSync = (gstin) => {
    setDraft((prev) => ({
      ...prev,
      gstinSyncEnabled: {
        ...prev.gstinSyncEnabled,
        [gstin]: !prev.gstinSyncEnabled?.[gstin],
      },
    }))
  }

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-slate-900 tracking-tight">Settings</h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Configure GST portal sync, CBIC DIN verification, and notice alert preferences
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[12.5px] font-medium shadow-2xs cursor-pointer self-start"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset local data</span>
        </button>
      </div>

      {toast && (
        <div className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-[12.5px] font-medium text-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        {/* Organization & Sync */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <h2 className="text-[14.5px] font-semibold text-slate-900">Portal &amp; Notice Sync</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
            <div>
              <label className="block text-[12px] font-medium text-slate-600 mb-1">Entity Name</label>
              <input
                value={draft.companyName}
                onChange={(e) => setDraft((d) => ({ ...d, companyName: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[13px]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-600 mb-1">
                Default Notice Owner
              </label>
              <select
                value={draft.defaultOwner}
                onChange={(e) => setDraft((d) => ({ ...d, defaultOwner: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[13px]"
              >
                <option value="Priya Nair">Priya Nair</option>
                <option value="Rohit Malhotra">Rohit Malhotra</option>
                <option value="Ankit Sharma">Ankit Sharma</option>
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-600 mb-1">
                GST Portal Sync Frequency
              </label>
              <select
                value={draft.autoSyncInterval}
                onChange={(e) => setDraft((d) => ({ ...d, autoSyncInterval: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[13px]"
              >
                <option value="Every 4 hours">Every 4 hours</option>
                <option value="Every 12 hours">Every 12 hours</option>
                <option value="Daily at 8:00 AM">Daily at 8:00 AM</option>
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-600 mb-1">
                Deadline Escalation Lead Time (days)
              </label>
              <input
                type="number"
                min="1"
                max="30"
                value={draft.deadlineAlertDays}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, deadlineAlertDays: Number(e.target.value || 7) }))
                }
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[13px]"
              />
            </div>
          </div>

          <div className="pt-2 space-y-2.5 border-t border-slate-100">
            <ToggleRow
              label="Auto-sync Additional Notices & Orders tab from GST Portal"
              checked={Boolean(draft.autoSyncNotices)}
              onChange={(v) => setDraft((d) => ({ ...d, autoSyncNotices: v }))}
            />
            <ToggleRow
              label="Automatically verify CBIC DIN on every uploaded or synced notice"
              checked={Boolean(draft.autoVerifyDin)}
              onChange={(v) => setDraft((d) => ({ ...d, autoVerifyDin: v }))}
            />
            <ToggleRow
              label="Enable WhatsApp reminders for pending ITC vendors"
              checked={Boolean(draft.whatsappReminders)}
              onChange={(v) => setDraft((d) => ({ ...d, whatsappReminders: v }))}
            />
            <ToggleRow
              label="Enable Email follow-ups for GSTR-1 / 3B defaults"
              checked={Boolean(draft.emailReminders)}
              onChange={(v) => setDraft((d) => ({ ...d, emailReminders: v }))}
            />
          </div>
        </div>

        {/* Registered GSTINs */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-3">
          <h2 className="text-[14.5px] font-semibold text-slate-900">Registered GSTINs (5)</h2>
          <div className="divide-y divide-slate-100">
            {COMPANY_GSTINS.map((g) => {
              const enabled = draft.gstinSyncEnabled?.[g.gstin] ?? true
              return (
                <div key={g.gstin} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[13px] font-semibold text-slate-800">{g.gstin}</div>
                    <div className="text-[12px] text-slate-400">
                      {g.state} · {g.plant}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleGstinSync(g.gstin)}
                    className={`px-3 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer transition-colors ${
                      enabled
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}
                  >
                    {enabled ? 'Auto-sync ON' : 'Paused'}
                  </button>
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[13px] font-semibold shadow-xs cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save settings
          </button>
        </div>
      </form>
    </div>
  )
}

function ToggleRow({ label, checked, onChange }) {
  return (
    <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
      <span className="text-[13px] text-slate-700">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 accent-[#2563EB] rounded cursor-pointer"
      />
    </label>
  )
}
