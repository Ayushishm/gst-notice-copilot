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
    doc.text(line, margin, y)
    y += lineHeight
  }

  doc.save(filename)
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

  const escapeCsv = (val) => {
    const s = String(val ?? '')
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`
    }
    return s
  }

  const lines = [
    headers.join(','),
    ...rows.map((r) =>
      [
        r.vendor,
        r.gstin,
        r.invoiceNo,
        r.date,
        r.returnPeriod,
        r.itcAmount,
        r.reason,
        r.filingStatus,
        r.action,
      ]
        .map(escapeCsv)
        .join(',')
    ),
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
