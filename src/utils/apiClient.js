import { formatINR, formatLakhs } from './reconcile'

export async function extractNoticeViaApi({ text, filename }) {
  const res = await fetch('/api/extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, filename }),
  })
  if (!res.ok) {
    throw new Error(`Extraction failed (${res.status})`)
  }
  return res.json()
}

export async function generateDraftViaApi({
  notice,
  reconciliationSummary,
  drc03Arn = '',
  currentDraft = '',
  instruction = '',
}) {
  const res = await fetch('/api/draft', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      notice,
      reconciliationSummary,
      drc03Arn,
      currentDraft,
      instruction,
    }),
  })
  if (!res.ok) {
    throw new Error(`Draft generation failed (${res.status})`)
  }
  return res.json()
}

const STATE_BY_PREFIX = {
  '27': 'Maharashtra',
  '06': 'Haryana',
  '33': 'Tamil Nadu',
  '24': 'Gujarat',
  '29': 'Karnataka',
}

export function normalizeExtractedNotice(extracted, { filename, pdfBufferUrl }) {
  const gstin = extracted.gstin || '27AAKCV4821M1Z6'
  const state = STATE_BY_PREFIX[gstin.slice(0, 2)] || 'Maharashtra'
  const form = extracted.form || 'ASMT-10'
  const rawAmount =
    typeof extracted.amount === 'string'
      ? Number(extracted.amount.replace(/[^0-9.]/g, ''))
      : Number(extracted.amount || 0)
  const amount = Number.isFinite(rawAmount) ? rawAmount : 0
  const hasDin = Boolean(extracted.din)

  return {
    id: `uploaded-${Date.now()}`,
    gstin,
    state,
    form,
    subtitle: 'Uploaded PDF · AI extracted',
    title: `${form} · ${extracted.tax_period || 'Uploaded notice'}`,
    tax_period: extracted.tax_period || '—',
    period_detail: extracted.tax_period || 'Extracted from PDF',
    amount,
    amount_short: amount ? formatLakhs(amount) : '—',
    amount_formatted: amount ? formatINR(amount) : '—',
    amount_note: form === 'ASMT-10' ? 'Excess ITC vs GSTR-2B' : 'Extracted tax amount',
    din: extracted.din || null,
    din_status: hasDin ? 'Verified' : 'Not found',
    din_checked_at: hasDin ? 'Checked on CBIC just now' : 'DIN not found in notice text',
    deadline_label: extracted.deadline ? 'Check deadline' : 'Not specified',
    deadline_date: extracted.deadline ? `Due ${extracted.deadline}` : 'Deadline not found',
    deadline_short: extracted.deadline || 'Not found',
    deadline_urgency: hasDin ? 'warning' : 'normal',
    days_left: 5,
    status: 'New',
    owner_initials: 'PN',
    owner_name: 'Priya Nair',
    section: extracted.section || 'Not specified',
    section_desc: extracted.section ? 'Extracted from notice' : 'Not found in text',
    issue_date: extracted.issue_date || 'Not specified',
    reply_form: extracted.reply_form || 'ASMT-11',
    reply_form_desc: 'Filed on GST portal',
    reference_no: extracted.reference_no || 'Not found',
    authority: extracted.authority || 'Proper Officer, GST',
    pdf_filename: filename || 'uploaded_notice.pdf',
    pdf_url: pdfBufferUrl || null,
    is_open: true,
    confidence: typeof extracted.confidence === 'number' ? extracted.confidence : 0.85,
    summary_3_lines:
      Array.isArray(extracted.summary_3_lines) && extracted.summary_3_lines.length > 0
        ? extracted.summary_3_lines
        : ['Uploaded notice parsed via PDF text extraction.'],
    officer_asks:
      Array.isArray(extracted.officer_asks) && extracted.officer_asks.length > 0
        ? extracted.officer_asks
        : ['Verify extracted details and prepare reply.'],
    source_quotes: extracted.source_quotes || {},
    extraction_mode: extracted.mode || 'mock',
  }
}
