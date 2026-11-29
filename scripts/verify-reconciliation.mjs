import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { reconcileITC } from '../src/utils/reconcile.js'

const dataDir = path.join(process.cwd(), 'src', 'data')
const pr = JSON.parse(fs.readFileSync(path.join(dataDir, 'purchase_register.json'), 'utf8'))
const g2b = JSON.parse(fs.readFileSync(path.join(dataDir, 'gstr2b.json'), 'utf8'))
const vf = JSON.parse(fs.readFileSync(path.join(dataDir, 'vendor_filings.json'), 'utf8'))

const result = reconcileITC(pr, g2b, vf)
const { summary } = result

console.log('Reconciliation summary:', {
  totalAmount: summary.totalAmount,
  invoiceCount: summary.invoiceCount,
  vendorCount: summary.vendorCount,
  defensibleAmount: summary.defensibleAmount,
  reverseAmount: summary.reverseAmount,
  pendingAmount: summary.pendingAmount,
  pendingVendorCount: summary.pendingVendorCount,
  byReason: summary.byReason.map((r) => ({
    reason: r.reason,
    amount: r.amount,
    vendorCount: r.vendorCount,
    pct: r.percentage,
  })),
})

assert.equal(summary.invoiceCount, 63, 'Expected 63 invoices')
assert.equal(summary.vendorCount, 40, 'Expected 40 unique vendors')
assert.equal(summary.totalAmount, 3820000, 'Total must equal 38,20,000')
assert.equal(summary.defensibleAmount, 2410000, 'Defensible must equal 24,10,000')
assert.equal(summary.reverseAmount, 960000, 'Must reverse must equal 9,60,000')
assert.equal(summary.pendingAmount, 450000, 'Pending vendor must equal 4,50,000')
assert.equal(summary.pendingVendorCount, 12, 'Pending vendor count must equal 12')
assert.equal(
  summary.defensibleAmount + summary.reverseAmount + summary.pendingAmount,
  summary.totalAmount,
  'Action buckets must sum to notice total'
)

const expectedReasons = {
  'Vendor filed nil 3B': { amount: 1180000, vendors: 9 },
  'Vendor filed late': { amount: 1230000, vendors: 14 },
  'Not in GSTR-2B': { amount: 940000, vendors: 11 },
  'Our booking error': { amount: 470000, vendors: 6 },
}

for (const r of summary.byReason) {
  assert.equal(r.amount, expectedReasons[r.reason].amount, `Mismatch for ${r.reason} amount`)
  assert.equal(r.vendorCount, expectedReasons[r.reason].vendors, `Mismatch for ${r.reason} vendors`)
}

// Verify Reason x Action matrix sums to 38,20,000 across rows and columns
const matrixRowTotal = summary.matrix.rows.reduce((s, row) => s + row.total, 0)
const matrixColTotal =
  summary.matrix.columnTotals.Defend +
  summary.matrix.columnTotals['Reverse ITC'] +
  summary.matrix.columnTotals['Chase vendor']
assert.equal(matrixRowTotal, 3820000, 'Matrix rows must sum to 38,20,000')
assert.equal(matrixColTotal, 3820000, 'Matrix columns must sum to 38,20,000')
for (const mRow of summary.matrix.rows) {
  assert.equal(
    mRow.Defend + mRow['Reverse ITC'] + mRow['Chase vendor'],
    mRow.total,
    `Matrix row ${mRow.reason} must sum accurately`
  )
}

// Verify every row has deterministic whyLine + valid riskLevel
for (const row of result.rows) {
  assert.ok(row.whyLine && row.whyLine.length > 10, `Missing whyLine on ${row.id}`)
  assert.ok(['Strong', 'Arguable', 'Weak'].includes(row.riskLevel), `Invalid riskLevel on ${row.id}`)
}

assert.ok(summary.estimatedInterest > 0, 'Estimated u/s 50 interest must be > 0')
assert.equal(
  summary.totalCashOutflow,
  summary.reverseAmount + summary.estimatedInterest,
  'Total cash outflow must equal reverseAmount + estimatedInterest'
)

console.log('Matrix & Interest Summary:', {
  matrixColTotals: summary.matrix.columnTotals,
  estimatedInterest: summary.estimatedInterest,
  totalCashOutflow: summary.totalCashOutflow,
})
console.log('ALL RECONCILIATION ASSERTIONS PASSED!')
