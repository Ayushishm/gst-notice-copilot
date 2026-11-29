/**
 * Format an integer rupee amount in Indian numbering system, e.g. 3820000 -> "₹38,20,000".
 */
export function formatINR(amount) {
  if (amount == null || Number.isNaN(Number(amount))) return '₹0'
  return '₹' + Number(amount).toLocaleString('en-IN')
}

/**
 * Format an amount in Lakhs, e.g. 3820000 -> "₹38.2L".
 */
export function formatLakhs(amount) {
  if (amount == null || Number.isNaN(Number(amount))) return '₹0.0L'
  const lakhs = Number(amount) / 100000
  return `₹${lakhs.toFixed(1)}L`
}

export const REASON_META = [
  {
    key: 'Vendor filed nil 3B',
    color: '#1E3A8A',
    dotClass: 'bg-[#1E3A8A]',
    barColor: '#1E3A8A',
  },
  {
    key: 'Vendor filed late',
    color: '#2563EB',
    dotClass: 'bg-[#2563EB]',
    barColor: '#2563EB',
  },
  {
    key: 'Not in GSTR-2B',
    color: '#60A5FA',
    dotClass: 'bg-[#60A5FA]',
    barColor: '#60A5FA',
  },
  {
    key: 'Our booking error',
    color: '#CBD5E1',
    dotClass: 'bg-[#CBD5E1]',
    barColor: '#CBD5E1',
  },
]

export const ACTION_LABELS = {
  Defend: 'Recommended: Defend',
  'Reverse ITC': 'Recommended: Reverse',
  'Chase vendor': 'Recommended: Chase vendor',
}

export const RISK_META = {
  Strong: { label: 'Strong', chipClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  Arguable: { label: 'Arguable', chipClass: 'bg-amber-50 text-amber-700 border border-amber-200' },
  Weak: { label: 'Weak', chipClass: 'bg-red-50 text-red-700 border border-red-200' },
}

const MONTH_INDEX = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
  Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
}

/**
 * Estimate months elapsed from GSTR-3B due date (20th of next month) to Dec 2026
 * for statutory Section 50 interest at 18% p.a. (labelled "estimate").
 */
function estimateInterestUs50(amount, returnPeriod) {
  if (!amount || amount <= 0) return 0
  const [monStr, yrStr] = String(returnPeriod || '').split(' ')
  const mon = MONTH_INDEX[monStr]
  const yr = Number(yrStr)
  let months = 20
  if (mon !== undefined && Number.isFinite(yr)) {
    // Target filing/payment month Dec 2026 (2026 * 12 + 11) minus due month (yr * 12 + mon + 1)
    months = Math.max(1, 2026 * 12 + 11 - (yr * 12 + mon + 1))
  }
  return Math.round((amount * 0.18 * (months / 12)) / 100) * 100
}

/**
 * Build deterministic WHY line and risk level from row reason, action, and vendor filing data.
 */
function buildRowWhyAndRisk({ inv, vf, matched2b, reason, action }) {
  const reminders = Number(vf.reminders_sent || 0)

  if (reason === 'Our booking error') {
    if (action === 'Reverse ITC') {
      return {
        riskLevel: 'Weak',
        whyLine:
          'Duplicate invoice booked twice in ERP → Ineligible double ITC u/s 16(2)(b)/(c)',
      }
    }
    return {
      riskLevel: 'Strong',
      whyLine: `${
        matched2b?.note || 'Clerical invoice/period mismatch in our books'
      } (reflected in 2B) → Procedural error, tax paid u/s 16(2)`,
    }
  }

  if (reason === 'Vendor filed nil 3B') {
    if (action === 'Defend') {
      return {
        riskLevel: 'Strong',
        whyLine: `Vendor filed GSTR-3B nil for ${inv.return_period}, later paid via DRC-03 → Tax discharged u/s 16(2)(c)`,
      }
    }
    if (action === 'Chase vendor') {
      return {
        riskLevel: 'Arguable',
        whyLine: `Vendor filed GSTR-3B as nil for ${inv.return_period} (${reminders} reminder${
          reminders === 1 ? '' : 's'
        } sent, vendor responded / pending proof) → ITC at risk u/s 16(2)(c)`,
      }
    }
    return {
      riskLevel: 'Weak',
      whyLine: `Vendor filed GSTR-3B as nil for ${inv.return_period} (tax unpaid, vendor unresponsive) → Ineligible ITC u/s 16(2)(c)`,
    }
  }

  if (reason === 'Vendor filed late') {
    return {
      riskLevel: 'Strong',
      whyLine: `${
        vf.status_label || 'Vendor filed GSTR-1 late'
      }, tax paid in full → Eligible ITC u/s 16(2)(aa)/(c)`,
    }
  }

  // Not in GSTR-2B
  if (action === 'Defend') {
    return {
      riskLevel: 'Strong',
      whyLine: `${
        vf.status_label || 'Reported in GSTR-1 of later period'
      } & tax paid → Timing variance only u/s 16(2)(aa)`,
    }
  }
  return {
    riskLevel: 'Arguable',
    whyLine: `No GSTR-1 filed for ${inv.return_period} yet (${reminders} reminder${
      reminders === 1 ? '' : 's'
    } sent, awaiting supplier) → ITC unconfirmed u/s 16(2)(aa)`,
  }
}

/**
 * Plain JavaScript GST ITC reconciliation engine.
 * Matches purchase_register invoices against gstr2b and vendor_filings,
 * classifies each invoice into one of 4 reasons and 3 actions,
 * and computes totals purely in code (never in AI).
 */
export function reconcileITC(purchaseRegister = [], gstr2b = [], vendorFilings = []) {
  const vendorMap = new Map()
  for (const vf of vendorFilings) {
    vendorMap.set(vf.vendor_gstin, vf)
  }

  const g2bByExactKey = new Map()
  const g2bByPrMatchKey = new Map()
  for (const row of gstr2b) {
    g2bByExactKey.set(`${row.vendor_gstin}::${row.invoice_no}`, row)
    if (row.matched_pr_invoice_no) {
      g2bByPrMatchKey.set(`${row.vendor_gstin}::${row.matched_pr_invoice_no}`, row)
    }
  }

  const rows = purchaseRegister.map((inv) => {
    const vf = vendorMap.get(inv.vendor_gstin) || {}
    const exact2b = g2bByExactKey.get(`${inv.vendor_gstin}::${inv.invoice_no}`)
    const matched2b = exact2b || g2bByPrMatchKey.get(`${inv.vendor_gstin}::${inv.invoice_no}`)

    // Determine discrepancy amount (claimed in 3B minus available in FY 2024-25 GSTR-2B)
    const fy2bAvailable = matched2b ? Number(matched2b.itc_available_fy2425 || 0) : 0
    const discrepancyAmount = Math.max(0, Number(inv.itc_claimed || 0) - fy2bAvailable)

    let reason = 'Not in GSTR-2B'
    let action = 'Chase vendor'
    let filingStatus = vf.status_label || 'Pending verification'

    // Rule 1: Duplicate booking in ERP -> Our booking error + Reverse ITC
    if (inv.is_duplicate_booking) {
      reason = 'Our booking error'
      action = 'Reverse ITC'
      filingStatus = vf.status_label || 'Booked twice in our ERP'
    }
    // Rule 2: Appears in GSTR-2B under a different/typo invoice number -> Our booking error + Defend
    else if (matched2b && matched2b.invoice_no !== inv.invoice_no) {
      reason = 'Our booking error'
      action = 'Defend'
      filingStatus = matched2b.note || `In 2B as ${matched2b.invoice_no} · typo in our books`
    }
    // Rule 3: Vendor filed GSTR-3B as NIL -> Vendor filed nil 3B
    else if (vf.gstr3b_status === 'NIL') {
      reason = 'Vendor filed nil 3B'
      filingStatus = vf.status_label || `GSTR-1 filed · GSTR-3B nil for ${inv.return_period}`
      if (vf.subsequent_drc03_paid && vf.tax_paid) {
        action = 'Defend'
      } else if (vf.response_pending && (vf.reminders_sent || 0) > 0) {
        action = 'Chase vendor'
      } else {
        action = 'Reverse ITC'
      }
    }
    // Rule 4: Vendor filed GSTR-1 / 3B late and tax is paid -> Vendor filed late + Defend
    else if (vf.gstr1_status === 'FILED_LATE' && vf.tax_paid) {
      reason = 'Vendor filed late'
      action = 'Defend'
      filingStatus = vf.status_label || 'GSTR-1 filed late · tax paid'
    }
    // Rule 5: Not in FY 2024-25 GSTR-2B
    else {
      reason = 'Not in GSTR-2B'
      if (vf.reported_in_later_gstr1 && vf.tax_paid) {
        action = 'Defend'
        filingStatus = vf.status_label || 'Reported in GSTR-1 of later period'
      } else {
        action = 'Chase vendor'
        filingStatus = vf.status_label || `No GSTR-1 for ${inv.return_period} yet`
      }
    }

    const { riskLevel, whyLine } = buildRowWhyAndRisk({
      inv,
      vf,
      matched2b,
      reason,
      action,
    })

    return {
      id: inv.id,
      vendor: inv.vendor_name,
      gstin: inv.vendor_gstin,
      invoiceNo: inv.invoice_no,
      date: inv.invoice_date,
      returnPeriod: inv.return_period,
      itcAmount: discrepancyAmount,
      reason,
      filingStatus,
      action,
      actionLabel: ACTION_LABELS[action] || `Recommended: ${action}`,
      riskLevel,
      whyLine,
    }
  })

  return summarizeReconciledRows(rows)
}

/**
 * Compute summary totals, Reason × Action matrix, and estimated Section 50 interest
 * purely in JavaScript from reconciled (and optionally user-overridden) rows.
 */
export function summarizeReconciledRows(rows = []) {
  let totalAmount = 0
  let defensibleAmount = 0
  let reverseAmount = 0
  let pendingAmount = 0
  let estimatedInterest = 0

  const allVendors = new Set()
  const pendingVendors = new Set()
  const reasonStatsMap = new Map()
  const matrixMap = new Map()

  for (const rMeta of REASON_META) {
    reasonStatsMap.set(rMeta.key, {
      reason: rMeta.key,
      amount: 0,
      vendors: new Set(),
      invoices: 0,
      color: rMeta.color,
      dotClass: rMeta.dotClass,
      barColor: rMeta.barColor,
    })
    matrixMap.set(rMeta.key, {
      reason: rMeta.key,
      dotClass: rMeta.dotClass,
      Defend: 0,
      'Reverse ITC': 0,
      'Chase vendor': 0,
      total: 0,
    })
  }

  for (const row of rows) {
    const effectiveAction = row.effectiveAction || row.action
    totalAmount += row.itcAmount
    allVendors.add(row.gstin)

    if (effectiveAction === 'Defend') defensibleAmount += row.itcAmount
    else if (effectiveAction === 'Reverse ITC') {
      reverseAmount += row.itcAmount
      estimatedInterest += estimateInterestUs50(row.itcAmount, row.returnPeriod)
    } else if (effectiveAction === 'Chase vendor') {
      pendingAmount += row.itcAmount
      pendingVendors.add(row.gstin)
    }

    const rStat = reasonStatsMap.get(row.reason)
    if (rStat) {
      rStat.amount += row.itcAmount
      rStat.vendors.add(row.gstin)
      rStat.invoices += 1
    }

    const mRow = matrixMap.get(row.reason)
    if (mRow && effectiveAction in mRow) {
      mRow[effectiveAction] += row.itcAmount
      mRow.total += row.itcAmount
    }
  }

  const byReason = REASON_META.map((rMeta) => {
    const stat = reasonStatsMap.get(rMeta.key)
    const pct = totalAmount > 0 ? Math.round((stat.amount / totalAmount) * 100) : 0
    return {
      reason: stat.reason,
      amount: stat.amount,
      amountLakhs: formatLakhs(stat.amount),
      vendorCount: stat.vendors.size,
      invoiceCount: stat.invoices,
      percentage: pct,
      color: stat.color,
      dotClass: stat.dotClass,
      barColor: stat.barColor,
    }
  })

  const totalCashOutflow = reverseAmount + estimatedInterest

  return {
    rows,
    summary: {
      totalAmount,
      totalLakhs: formatLakhs(totalAmount),
      totalFormatted: formatINR(totalAmount),
      invoiceCount: rows.length,
      vendorCount: allVendors.size,
      defensibleAmount,
      defensibleLakhs: formatLakhs(defensibleAmount),
      defensibleFormatted: formatINR(defensibleAmount),
      reverseAmount,
      reverseLakhs: formatLakhs(reverseAmount),
      reverseFormatted: formatINR(reverseAmount),
      estimatedInterest,
      estimatedInterestLakhs: formatLakhs(estimatedInterest),
      estimatedInterestFormatted: formatINR(estimatedInterest),
      totalCashOutflow,
      totalCashOutflowLakhs: formatLakhs(totalCashOutflow),
      totalCashOutflowFormatted: formatINR(totalCashOutflow),
      pendingAmount,
      pendingLakhs: formatLakhs(pendingAmount),
      pendingFormatted: formatINR(pendingAmount),
      pendingVendorCount: pendingVendors.size,
      pendingVendorList: Array.from(pendingVendors),
      byReason,
      matrix: {
        rows: REASON_META.map((r) => matrixMap.get(r.key)),
        columnTotals: {
          Defend: defensibleAmount,
          'Reverse ITC': reverseAmount,
          'Chase vendor': pendingAmount,
          total: totalAmount,
        },
      },
    },
  }
}
