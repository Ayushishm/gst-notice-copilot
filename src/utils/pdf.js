import * as pdfjsLib from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { jsPDF } from 'jspdf'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker

/**
 * Extract full text from a PDF ArrayBuffer or File using pdfjs-dist.
 */
export async function extractTextFromPdfSource(source) {
  const data = source instanceof ArrayBuffer ? source : await source.arrayBuffer()
  const loadingTask = pdfjsLib.getDocument({ data })
  const pdf = await loadingTask.promise
  const pageTexts = []

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    const strings = content.items.map((item) => item.str)
    pageTexts.push(strings.join(' '))
  }

  return {
    numPages: pdf.numPages,
    text: pageTexts.join('\n\n'),
  }
}

/**
 * Load a PDFDocumentProxy from a URL or ArrayBuffer for rendering pages.
 */
export async function loadPdfDocument(src) {
  if (typeof src === 'string') {
    return pdfjsLib.getDocument(src).promise
  }
  const data = src instanceof ArrayBuffer ? src : await src.arrayBuffer()
  return pdfjsLib.getDocument({ data }).promise
}

/**
 * Convert plain draft text into clean Word-ready HTML paragraphs/lists.
 */
export function textToRichHtml(text = '') {
  const escapeHtml = (s) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')

  const lines = String(text || '').split('\n')
  const blocks = []
  let listType = null
  let listItems = []

  const flushList = () => {
    if (listItems.length === 0) return
    const tag = listType === 'ol' ? 'ol' : 'ul'
    blocks.push(`<${tag}>${listItems.map((li) => `<li>${li}</li>`).join('')}</${tag}>`)
    listItems = []
    listType = null
  }

  for (const rawLine of lines) {
    const trimmed = rawLine.trim()
    if (!trimmed) {
      flushList()
      blocks.push('<p><br></p>')
      continue
    }

    const bulletMatch = trimmed.match(/^(?:•|-|\*)\s+(.*)$/)
    if (bulletMatch) {
      if (listType && listType !== 'ul') flushList()
      listType = 'ul'
      listItems.push(escapeHtml(bulletMatch[1]))
      continue
    }

    flushList()
    let formatted = escapeHtml(rawLine)
    formatted = formatted.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    formatted = formatted.replace(/(^|\s)_(.+?)_(?=\s|$|[.,;:])/g, '$1<em>$2</em>')

    if (/^(Subject:|Ref:|Reference:)/i.test(trimmed)) {
      blocks.push(`<p><strong>${formatted}</strong></p>`)
    } else {
      blocks.push(`<p>${formatted}</p>`)
    }
  }

  flushList()
  return blocks.join('')
}

/**
 * Convert HTML from the rich editor into clean plain text preserving bullets & numbering.
 */
export function richHtmlToPlainText(html = '') {
  if (!html) return ''
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const out = []

  const walkBlock = (node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent || ''
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return ''
    const tag = node.tagName.toLowerCase()
    if (tag === 'br') return '\n'
    if (tag === 'ul') {
      const items = Array.from(node.children).map((li) => `• ${li.textContent.trim()}`)
      return items.join('\n')
    }
    if (tag === 'ol') {
      const items = Array.from(node.children).map(
        (li, idx) => `${idx + 1}. ${li.textContent.trim()}`
      )
      return items.join('\n')
    }
    return Array.from(node.childNodes).map(walkBlock).join('')
  }

  for (const child of Array.from(doc.body.childNodes)) {
    const text = walkBlock(child)
    out.push(text.replace(/\n+$/, ''))
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim()
}

/**
 * Download the ASMT-11 reply text as a formatted PDF file.
 */
export function downloadReplyAsPdf(draftText, filename = 'ASMT-11_Reply_Draft.pdf') {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 52
  const maxWidth = pageWidth - margin * 2

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10.5)

  const lines = doc.splitTextToSize(draftText || '', maxWidth)
  let y = 64
  const lineHeight = 16

  for (const line of lines) {
    if (y > 775) {
      doc.addPage()
      y = 60
    }
    const isHeading = /^(Subject:|Ref:|Reference:|To,|Yours faithfully)/i.test(line.trim())
    doc.setFont('helvetica', isHeading ? 'bold' : 'normal')
    doc.text(line, margin, y)
    y += lineHeight
  }

  doc.save(filename)
}

/**
 * Escape and download any tabular dataset as a CSV (Excel-compatible) file.
 */
export function downloadCsv(headers, rowArrays, filename = 'export.csv') {
  const escapeCsv = (val) => {
    const s = String(val ?? '')
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`
    }
    return s
  }

  const lines = [
    headers.map(escapeCsv).join(','),
    ...rowArrays.map((row) => row.map(escapeCsv).join(',')),
  ]

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * Export reconciled invoice rows as a CSV (Excel-compatible) file.
 */
export function downloadReconciliationCsv(rows, filename = 'Annexure_A_Reconciliation.csv') {
  const headers = [
    'Vendor',
    'GSTIN',
    'Invoice No',
    'Date',
    'Return Period',
    'ITC Amount (INR)',
    'Mismatch Reason',
    'Vendor Filing Status',
    'Recommended Action',
  ]

  const rowArrays = rows.map((r) => [
    r.vendor,
    r.gstin,
    r.invoiceNo,
    r.date,
    r.returnPeriod,
    r.itcAmount,
    r.reason,
    r.filingStatus,
    r.action,
  ])

  downloadCsv(headers, rowArrays, filename)
}
