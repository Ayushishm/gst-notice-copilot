import { createContext, useContext, useMemo, useState } from 'react'
import initialNotices from '../data/notices.json'
import purchaseRegister from '../data/purchase_register.json'
import gstr2b from '../data/gstr2b.json'
import vendorFilings from '../data/vendor_filings.json'
import {
  DEFAULT_SETTINGS,
  INITIAL_EWAY_BILLS,
  INITIAL_E_INVOICES,
  INITIAL_RETURNS,
} from '../data/modulesData'
import { reconcileITC, summarizeReconciledRows } from '../utils/reconcile'

const NoticesContext = createContext(null)

const FEEDBACK_STORAGE_KEY = 'gst_copilot_draft_feedback'
const CHECKLIST_STORAGE_KEY = 'gst_copilot_checklist_state'
const SETTINGS_STORAGE_KEY = 'gst_copilot_settings'

function loadStoredJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function NoticesProvider({ children }) {
  const [notices, setNotices] = useState(initialNotices)
  const [selectedGstin, setSelectedGstin] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [uploadModalOpen, setUploadModalOpen] = useState(false)
  const [draftsByNotice, setDraftsByNotice] = useState({})
  const [feedbackByNotice, setFeedbackByNotice] = useState(() =>
    loadStoredJson(FEEDBACK_STORAGE_KEY, {})
  )
  const [checklistByNotice, setChecklistByNotice] = useState(() =>
    loadStoredJson(CHECKLIST_STORAGE_KEY, {})
  )
  const [approvalByNotice, setApprovalByNotice] = useState({})
  const [caReviewByNotice, setCaReviewByNotice] = useState({})
  const [drc03ArnByNotice, setDrc03ArnByNotice] = useState({})
  const [actionOverrides, setActionOverrides] = useState({})

  // Other GST compliance module state
  const [gstReturns, setGstReturns] = useState(INITIAL_RETURNS)
  const [eInvoices, setEInvoices] = useState(INITIAL_E_INVOICES)
  const [ewayBills, setEwayBills] = useState(INITIAL_EWAY_BILLS)
  const [vendors, setVendors] = useState(vendorFilings)
  const [settings, setSettingsState] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...loadStoredJson(SETTINGS_STORAGE_KEY, {}),
  }))

  // Plain JavaScript reconciliation — never inside AI
  const baseReconciliation = useMemo(
    () => reconcileITC(purchaseRegister, gstr2b, vendors),
    [vendors]
  )

  // Apply any user action overrides + notes while keeping deterministic totals accurate
  const reconciliation = useMemo(() => {
    const hasOverrides = Object.keys(actionOverrides).length > 0
    if (!hasOverrides) return baseReconciliation
    const mergedRows = baseReconciliation.rows.map((row) => {
      const ov = actionOverrides[row.id]
      if (!ov) return row
      return {
        ...row,
        effectiveAction: ov.action || row.action,
        overrideAction: ov.action || null,
        overrideNote: ov.note || '',
      }
    })
    return summarizeReconciledRows(mergedRows)
  }, [baseReconciliation, actionOverrides])

  const uniqueGstins = useMemo(() => {
    const seen = new Map()
    for (const n of notices) {
      if (!seen.has(n.gstin)) seen.set(n.gstin, n.state)
    }
    return Array.from(seen.entries()).map(([gstin, state]) => ({ gstin, state }))
  }, [notices])

  const openNoticeCount = useMemo(
    () => notices.filter((n) => n.is_open).length,
    [notices]
  )

  function addNotice(newNotice) {
    setNotices((prev) => [newNotice, ...prev])
  }

  function updateDraft(noticeId, text, savedAt = null, meta = {}) {
    const nowLabel =
      savedAt ||
      new Date().toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })
    setDraftsByNotice((prev) => {
      const existing = prev[noticeId] || {}
      return {
        ...prev,
        [noticeId]: {
          text,
          html: meta.html !== undefined ? meta.html : existing.html,
          mode: meta.mode || existing.mode || 'gemini',
          model: meta.model || existing.model || '',
          savedAt: nowLabel,
        },
      }
    })
  }

  function setDraftFeedback(noticeId, vote) {
    const entry = {
      noticeId,
      vote,
      timestamp: new Date().toISOString(),
    }
    console.log('[GST Notice Copilot] Draft feedback:', entry)
    setFeedbackByNotice((prev) => {
      const next = { ...prev, [noticeId]: entry }
      try {
        localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // ignore storage quota errors
      }
      return next
    })
  }

  function toggleChecklistItem(noticeId, itemId, defaultChecked = false) {
    setChecklistByNotice((prev) => {
      const current = prev[noticeId] || {}
      const currentVal = itemId in current ? current[itemId] : defaultChecked
      const next = {
        ...prev,
        [noticeId]: { ...current, [itemId]: !currentVal },
      }
      try {
        localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // ignore
      }
      return next
    })
  }

  function setChecklistItemValue(noticeId, itemId, value) {
    setChecklistByNotice((prev) => {
      const current = prev[noticeId] || {}
      const next = {
        ...prev,
        [noticeId]: { ...current, [itemId]: Boolean(value) },
      }
      try {
        localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // ignore
      }
      return next
    })
  }

  function requestApproval(noticeId) {
    const requestedAt = new Date().toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
    setApprovalByNotice((prev) => ({
      ...prev,
      [noticeId]: { requested: true, requestedAt },
    }))
  }

  function updateCaReview(noticeId, status, reviewerName = 'M/s Desai & Associates, CA') {
    const timestamp = new Date().toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
    setCaReviewByNotice((prev) => ({
      ...prev,
      [noticeId]: { status, reviewerName, timestamp },
    }))
  }

  function setRowActionOverride(rowId, action, note = '') {
    setActionOverrides((prev) => {
      if (!action && !note) {
        const next = { ...prev }
        delete next[rowId]
        return next
      }
      return {
        ...prev,
        [rowId]: { action, note },
      }
    })
  }

  function setDrc03Arn(noticeId, arn) {
    setDrc03ArnByNotice((prev) => ({ ...prev, [noticeId]: arn }))
  }

  function fileGstReturn(returnId) {
    const arn = `AA${Math.floor(1000000000000 + Math.random() * 8999999999999)}`
    setGstReturns((prev) =>
      prev.map((r) =>
        r.id === returnId
          ? { ...r, status: 'Filed', arn, filedDate: '29 Nov 2026' }
          : r
      )
    )
    return arn
  }

  function generateIrn(record) {
    const hex = Array.from({ length: 64 }, () =>
      Math.floor(Math.random() * 16).toString(16)
    ).join('')
    const ackNo = `1126${Math.floor(10000000000 + Math.random() * 89999999999)}`
    if (record.id) {
      setEInvoices((prev) =>
        prev.map((inv) =>
          inv.id === record.id
            ? { ...inv, irn: hex, ackNo, status: 'IRN Generated' }
            : inv
        )
      )
    } else {
      const created = {
        ...record,
        id: `EINV-${Date.now().toString().slice(-4)}`,
        invoiceDate: '29 Nov 2026',
        irn: hex,
        ackNo,
        status: 'IRN Generated',
      }
      setEInvoices((prev) => [created, ...prev])
    }
  }

  function cancelIrn(einvId) {
    setEInvoices((prev) =>
      prev.map((inv) => (inv.id === einvId ? { ...inv, status: 'Cancelled' } : inv))
    )
  }

  function createEwayBill(draft) {
    const ewbNo = `${draft.gstin.slice(0, 2)}1009${Math.floor(100000 + Math.random() * 899999)}`
    const created = {
      ...draft,
      id: `EWB-${Date.now().toString().slice(-4)}`,
      ewbNo,
      validUpto: '30 Nov 2026, 11:59 PM',
      status: 'Active',
    }
    setEwayBills((prev) => [created, ...prev])
    return created
  }

  function updateEwayBill(ewbId, updates) {
    setEwayBills((prev) =>
      prev.map((ewb) => (ewb.id === ewbId ? { ...ewb, ...updates } : ewb))
    )
  }

  function sendVendorReminders(vendorGstins) {
    const targetSet = new Set(vendorGstins)
    setVendors((prev) =>
      prev.map((v) =>
        targetSet.has(v.vendor_gstin)
          ? { ...v, reminders_sent: (v.reminders_sent || 0) + 1 }
          : v
      )
    )
  }

  function updateSettings(nextPartial) {
    setSettingsState((prev) => {
      const next = { ...prev, ...nextPartial }
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // ignore
      }
      return next
    })
  }

  function resetDemoState() {
    try {
      localStorage.removeItem(FEEDBACK_STORAGE_KEY)
      localStorage.removeItem(CHECKLIST_STORAGE_KEY)
      localStorage.removeItem(SETTINGS_STORAGE_KEY)
    } catch {
      // ignore
    }
    setFeedbackByNotice({})
    setChecklistByNotice({})
    setSettingsState(DEFAULT_SETTINGS)
  }

  const value = {
    notices,
    addNotice,
    selectedGstin,
    setSelectedGstin,
    searchQuery,
    setSearchQuery,
    uniqueGstins,
    openNoticeCount,
    uploadModalOpen,
    setUploadModalOpen,
    reconciliation,
    draftsByNotice,
    updateDraft,
    feedbackByNotice,
    setDraftFeedback,
    checklistByNotice,
    toggleChecklistItem,
    setChecklistItemValue,
    approvalByNotice,
    requestApproval,
    caReviewByNotice,
    updateCaReview,
    actionOverrides,
    setRowActionOverride,
    drc03ArnByNotice,
    setDrc03Arn,
    gstReturns,
    fileGstReturn,
    eInvoices,
    generateIrn,
    cancelIrn,
    ewayBills,
    createEwayBill,
    updateEwayBill,
    vendors,
    sendVendorReminders,
    settings,
    updateSettings,
    resetDemoState,
  }

  return <NoticesContext.Provider value={value}>{children}</NoticesContext.Provider>
}

export function useNotices() {
  const ctx = useContext(NoticesContext)
  if (!ctx) throw new Error('useNotices must be used within NoticesProvider')
  return ctx
}
