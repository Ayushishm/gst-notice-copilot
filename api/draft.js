const DRAFT_SYSTEM_PROMPT = `You are a senior Indian GST litigation and compliance specialist drafting a formal reply in Form GST ASMT-11.
STRICT RULES:
1. Use ONLY the exact numbers, invoice counts, vendor counts, GSTIN, reference number, DIN, and dates provided in the input JSON.
2. NEVER invent, estimate, alter, or recalculate any rupee figures, invoice counts, or vendor counts.
3. Structure the reply clearly for submission on the GST portal: To Proper Officer, Subject, Reference & DIN, Para 1 (notice reference), Para 2(a) Eligible/Defensible ITC, Para 2(b) Reversed ITC via DRC-03 with interest u/s 50, Para 2(c) Pending vendor confirmations, Para 3 prayer to drop proceedings, and Authorised Signatory block.
4. Return JSON ONLY: { "draft": string }.`

function formatINR(amount) {
  return '₹' + Number(amount || 0).toLocaleString('en-IN')
}

export function buildMockDraft({ notice = {}, summary = {}, drc03Arn = '' }) {
  const gstin = notice.gstin || '27AAKCV4821M1Z6'
  const period = notice.tax_period || 'FY 2024-25'
  const issueDate = notice.issue_date === '4 Nov 2026' ? '04.11.2026' : notice.issue_date || '04.11.2026'
  const refNo = notice.reference_no || 'ZD271126004418X'
  const din = notice.din || 'CBIC-DIN 20261164MH0000418273'
  const authority = notice.authority || 'Range-IV, Pune-I Commissionerate'
  const replyForm = notice.reply_form || 'ASMT-11'
  const form = notice.form || 'ASMT-10'

  const totalFormatted = summary.totalFormatted || formatINR(summary.totalAmount || notice.amount || 3820000)
  const defensibleFormatted = summary.defensibleFormatted || formatINR(summary.defensibleAmount || 2410000)
  const reverseFormatted = summary.reverseFormatted || formatINR(summary.reverseAmount || 960000)
  const pendingFormatted = summary.pendingFormatted || formatINR(summary.pendingAmount || 450000)
  const invoiceCount = summary.invoiceCount || 63
  const vendorCount = summary.vendorCount || 40
  const pendingVendorCount = summary.pendingVendorCount || 12
  const arnText = drc03Arn ? drc03Arn : '[DRC-03 ARN]'

  return `To,
The Proper Officer
${authority}

Subject: Reply in Form GST ${replyForm} to notice in Form GST ${form} dated ${issueDate} – GSTIN ${gstin} – ${period}

Ref: Reference No. ${refNo} · DIN ${din}

Respected Sir/Madam,

1. We refer to the above notice, which points out that ITC of ${totalFormatted} availed in GSTR-3B is higher than the ITC reflected in GSTR-2B for ${period}.

2. We have reconciled the difference invoice by invoice for ${invoiceCount} invoices from ${vendorCount} suppliers. The reconciliation is enclosed as Annexure A. In summary:

(a) ${defensibleFormatted} is eligible ITC. The suppliers have since filed their returns and paid the tax, or the difference is a clerical error in invoice numbers. These invoices now appear in GSTR-2A/2B of later periods.
(b) ${reverseFormatted} has been reversed through Form DRC-03 along with interest under Section 50 (ARN ${arnText}).
(c) ${pendingFormatted} is pending confirmation from ${pendingVendorCount} suppliers. We will submit their filing proof within 15 days.

3. We request you to accept this explanation and drop the proceedings for the amount in para 2(a), and to take note of the reversal made in para 2(b).

Yours faithfully,
For Vardhan Autotech Ltd
Rohit Malhotra
Senior Manager – Indirect Tax (Authorised Signatory)
Date: [DATE OF FILING]`
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { notice = {}, reconciliationSummary = {}, drc03Arn = '' } = req.body || {}
  const apiKey = process.env.GEMINI_API_KEY

  if (!apiKey) {
    return res.status(200).json({
      draft: buildMockDraft({ notice, summary: reconciliationSummary, drc03Arn }),
      mode: 'mock',
    })
  }

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`

    const payloadInput = {
      company: 'Vardhan Autotech Ltd',
      signatory: 'Rohit Malhotra, Senior Manager – Indirect Tax (Authorised Signatory)',
      notice: {
        form: notice.form || 'ASMT-10',
        reply_form: notice.reply_form || 'ASMT-11',
        gstin: notice.gstin,
        tax_period: notice.tax_period,
        issue_date: notice.issue_date,
        reference_no: notice.reference_no,
        din: notice.din,
        authority: notice.authority,
      },
      reconciliation_summary: {
        total_amount_inr: reconciliationSummary.totalAmount,
        total_formatted: reconciliationSummary.totalFormatted,
        invoice_count: reconciliationSummary.invoiceCount,
        vendor_count: reconciliationSummary.vendorCount,
        defensible_formatted: reconciliationSummary.defensibleFormatted,
        must_reverse_formatted: reconciliationSummary.reverseFormatted,
        pending_vendor_formatted: reconciliationSummary.pendingFormatted,
        pending_vendor_count: reconciliationSummary.pendingVendorCount,
        drc03_arn: drc03Arn || '[DRC-03 ARN]',
      },
    }

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: DRAFT_SYSTEM_PROMPT }] },
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Draft the formal reply using ONLY these verified facts and totals:\n${JSON.stringify(
                  payloadInput,
                  null,
                  2
                )}`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    })

    if (!response.ok) {
      throw new Error(`Gemini API HTTP ${response.status}`)
    }

    const data = await response.json()
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text
    if (!rawText) {
      throw new Error('Empty Gemini draft response')
    }

    const parsed = JSON.parse(rawText)
    if (!parsed?.draft) {
      throw new Error('Missing draft field in Gemini JSON')
    }

    return res.status(200).json({ draft: parsed.draft, mode: 'gemini' })
  } catch (err) {
    console.error('/api/draft fallback to mock:', err?.message)
    return res.status(200).json({
      draft: buildMockDraft({ notice, summary: reconciliationSummary, drc03Arn }),
      mode: 'mock',
    })
  }
}
