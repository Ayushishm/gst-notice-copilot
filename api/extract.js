const SYSTEM_PROMPT = `You are a GST compliance extraction assistant. Extract structured fields from the provided Indian GST notice text.
STRICT RULES:
1. Return valid JSON ONLY, matching the exact schema below.
2. Never invent numbers, amounts, GSTINs, DINs, reference numbers, or dates. If a field is not explicitly present in the notice text, return null for that field.
3. Every entry in source_quotes must be an exact substring or verbatim excerpt copied from the notice text.
4. Keep summary_3_lines to 3 concise plain-English bullet strings explaining what the notice is, its legal status, and what action/deadline applies.
5. Set confidence between 0 and 1 reflecting how clearly and completely the text matched the fields.

JSON Schema:
{
  "form": string | null,
  "section": string | null,
  "gstin": string | null,
  "tax_period": string | null,
  "amount": number | null,
  "issue_date": string | null,
  "deadline": string | null,
  "din": string | null,
  "reply_form": string | null,
  "reference_no": string | null,
  "authority": string | null,
  "summary_3_lines": string[],
  "officer_asks": string[],
  "confidence": number,
  "source_quotes": {
    "section": string | null,
    "form": string | null,
    "tax_period": string | null,
    "amount": string | null,
    "reply_form": string | null,
    "deadline": string | null
  }
}`

function formatLakhs(amount) {
  if (!amount) return '₹0'
  return `₹${(Number(amount) / 100000).toFixed(1)}L`
}

function buildMockExtraction(text = '', filename = '') {
  const clean = String(text || '')
  const isSample =
    clean.includes('ZD271126004418X') ||
    clean.includes('20261164MH0000418273') ||
    filename.toLowerCase().includes('asmt10_sample')

  if (isSample) {
    return {
      form: 'ASMT-10',
      section: 'Section 61',
      gstin: '27AAKCV4821M1Z6',
      tax_period: 'FY 2024-25',
      amount: 3820000,
      issue_date: '4 Nov 2026',
      deadline: '4 Dec 2026',
      din: 'CBIC-DIN 20261164MH0000418273',
      reply_form: 'ASMT-11',
      reference_no: 'ZD271126004418X',
      authority: 'Range-IV, Pune-I Commissionerate',
      summary_3_lines: [
        'The officer says you claimed ₹38.2L more ITC in GSTR-3B than your GSTR-2B shows for FY 2024-25.',
        'This is a scrutiny notice, not a demand yet. A clear explanation can close it.',
        'Reply in Form ASMT-11 with an invoice-wise reconciliation by 4 Dec 2026.',
      ],
      officer_asks: [
        'Explain why ITC in GSTR-3B is ₹38.2L higher than in GSTR-2B',
        'Show the difference invoice by invoice, vendor by vendor',
        'If any ITC is not eligible, reverse it with interest under Section 50',
        'Reply in ASMT-11 by 4 Dec 2026, or proceedings may start',
      ],
      confidence: 0.96,
      source_quotes: {
        section: 'Section 61 of the CGST / MGST Act, 2017 - Scrutiny of returns',
        form: 'FORM GST ASMT-10 [See rule 99(1)] · Reference No.: ZD271126004418X Date: 04/11/2026',
        tax_period: 'Tax period: April 2024 - March 2025 (FY 2024-25)',
        amount: '1. ITC availed in GSTR-3B: 4,12,58,300 | 2. ITC as per GSTR-2B: 3,74,38,300 | 3. Excess ITC availed: 38,20,000',
        reply_form: 'You are hereby directed to explain the reasons for the aforesaid discrepancies in Form GST ASMT-11 by 04/12/2026',
        deadline: 'You are hereby directed to explain the reasons for the aforesaid discrepancies in Form GST ASMT-11 by 04/12/2026.',
      },
      mode: 'mock',
    }
  }

  // Extract genuinely from uploaded PDF text without inventing missing fields
  const formMatch = clean.match(/\b(ASMT-10|DRC-01A|DRC-01C|DRC-01)\b/i)
  const gstinMatch = clean.match(/\b(\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z])\b/)
  const dinMatch = clean.match(/(?:CBIC-DIN\s*[:\-]?\s*|DIN\s*[:\-]\s*)([A-Z0-9-]{10,25})/i)
  const refMatch = clean.match(/Reference\s*No\.?\s*[:\-]\s*([A-Z0-9]+)/i)
  const sectionMatch = clean.match(/Section\s+(\d+(?:\(\d+\))?)|Rule\s+(\d+[A-Z]?)/i)
  const periodMatch = clean.match(/(FY\s*\d{4}-\d{2}|(?:April|Apr|Jan|Feb|Mar|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}\s*[–-]\s*[A-Za-z]+\s+\d{4})/i)
  const dateMatches = [...clean.matchAll(/\b(\d{2}\/\d{2}\/\d{4})\b/g)].map((m) => m[1])
  const amountMatch = clean.match(/(?:Excess\s+ITC|discrepanc(?:y|ies)|short\s+paid|demand|Total)[^0-9]{0,40}([\d,]{4,15})/i)

  const parsedAmount = amountMatch ? Number(amountMatch[1].replace(/,/g, '')) : null
  const form = formMatch ? formMatch[1].toUpperCase() : null
  const replyForm =
    form === 'ASMT-10'
      ? 'ASMT-11'
      : form === 'DRC-01C'
      ? 'DRC-01C Part B'
      : form === 'DRC-01A'
      ? 'DRC-01A Part B'
      : form === 'DRC-01'
      ? 'DRC-06'
      : null

  const foundFields = [form, gstinMatch?.[1], parsedAmount, dinMatch?.[1], dateMatches[1] || dateMatches[0]].filter(Boolean).length
  const confidence = Number(Math.min(0.92, Math.max(0.45, 0.35 + foundFields * 0.12)).toFixed(2))

  return {
    form,
    section: sectionMatch ? sectionMatch[0] : null,
    gstin: gstinMatch ? gstinMatch[1] : null,
    tax_period: periodMatch ? periodMatch[1] : null,
    amount: Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : null,
    issue_date: dateMatches[0] || null,
    deadline: dateMatches[1] || null,
    din: dinMatch ? (dinMatch[0].includes('CBIC-DIN') ? dinMatch[0] : `CBIC-DIN ${dinMatch[1]}`) : null,
    reply_form: replyForm,
    reference_no: refMatch ? refMatch[1] : null,
    authority: null,
    summary_3_lines: [
      `${form || 'GST Notice'}${parsedAmount ? ` involving ${formatLakhs(parsedAmount)}` : ''} extracted from uploaded document${gstinMatch ? ` for GSTIN ${gstinMatch[1]}` : ''}.`,
      dinMatch ? `DIN ${dinMatch[1]} detected in notice text.` : 'No CBIC DIN was detected in the notice text — verify authenticity before replying.',
      `Prepare reply${replyForm ? ` in Form ${replyForm}` : ''}${dateMatches[1] ? ` before ${dateMatches[1]}` : ''}.`,
    ],
    officer_asks: [
      'Review discrepancies cited in the notice and prepare invoice-wise reconciliation',
      replyForm ? `Submit response in Form ${replyForm}` : 'Submit formal response on the GST portal',
    ],
    confidence,
    source_quotes: {
      section: sectionMatch ? sectionMatch[0] : null,
      form: formMatch ? formMatch[0] : null,
      tax_period: periodMatch ? periodMatch[0] : null,
      amount: amountMatch ? amountMatch[0] : null,
      reply_form: replyForm ? `Reply in ${replyForm}` : null,
      deadline: dateMatches[1] ? `By ${dateMatches[1]}` : null,
    },
    mode: 'mock',
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { text = '', filename = '' } = req.body || {}
  if (!text || typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: 'Notice text is required' })
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return res.status(200).json(buildMockExtraction(text, filename))
  }

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Filename: ${filename || 'notice.pdf'}\n\nNotice Text:\n${text.slice(0, 24000)}`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      }),
    })

    if (!response.ok) {
      throw new Error(`Gemini API HTTP ${response.status}`)
    }

    const payload = await response.json()
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text
    if (!rawText) {
      throw new Error('Empty Gemini response')
    }

    const parsed = JSON.parse(rawText)
    return res.status(200).json({ ...parsed, mode: 'gemini' })
  } catch (err) {
    console.error('/api/extract fallback to mock:', err?.message)
    return res.status(200).json(buildMockExtraction(text, filename))
  }
}
