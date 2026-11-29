import { createContext, useContext, useMemo, useState } from 'react'
import initialNotices from '../data/notices.json'
import purchaseRegister from '../data/purchase_register.json'
import gstr2b from '../data/gstr2b.json'
import vendorFilings from '../data/vendor_filings.json'
import { reconcileITC } from '../utils/reconcile'

const NoticesContext = createContext(null)

const FEEDBACK_STORAGE_KEY = 'gst_copilot_draft_feedback'
const CHECKLIST_STORAGE_KEY = 'gst_copilot_checklist_state'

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
  const [drc03ArnByNotice, setDrc03ArnByNotice] = useState({})

  // Plain JavaScript reconciliation — never inside AI
  const reconciliation = useMemo(
    () => reconcileITC(purchaseRegister, gstr2b, vendorFilings),
    []
  )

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

  function updateDraft(noticeId, text, savedAt = null) {
    const nowLabel =
      savedAt ||
      new Date().toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })
    setDraftsByNotice((prev) => ({
      ...prev,
      [noticeId]: { text, savedAt: nowLabel },
    }))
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

  function setDrc03Arn(noticeId, arn) {
    setDrc03ArnByNotice((prev) => ({ ...prev, [noticeId]: arn }))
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
    drc03ArnByNotice,
    setDrc03Arn,
  }

  return <NoticesContext.Provider value={value}>{children}</NoticesContext.Provider>
}

export function useNotices() {
  const ctx = useContext(NoticesContext)
  if (!ctx) throw new Error('useNotices must be used within NoticesProvider')
  return ctx
}
