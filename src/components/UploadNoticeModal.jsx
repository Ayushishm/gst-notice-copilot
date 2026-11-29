import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload, FileText, Sparkles, X, Loader2, AlertCircle } from 'lucide-react'
import { useNotices } from '../context/NoticesContext'
import { extractTextFromPdfSource } from '../utils/pdf'
import { extractNoticeViaApi, normalizeExtractedNotice } from '../utils/apiClient'

export default function UploadNoticeModal() {
  const { uploadModalOpen, setUploadModalOpen, addNotice } = useNotices()
  const navigate = useNavigate()
  const fileInputRef = useRef(null)

  const [loading, setLoading] = useState(false)
  const [stepLabel, setStepLabel] = useState('')
  const [error, setError] = useState('')

  if (!uploadModalOpen) return null

  const processPdf = async ({ buffer, filename, blobUrl }) => {
    setLoading(true)
    setError('')
    try {
      setStepLabel('Extracting text from PDF with pdfjs-dist...')
      const { text } = await extractTextFromPdfSource(buffer)
      if (!text || !text.trim()) {
        throw new Error('No readable text found in this PDF.')
      }

      setStepLabel('Analyzing notice fields via /api/extract...')
      const extracted = await extractNoticeViaApi({ text, filename })
      const notice = normalizeExtractedNotice(extracted, {
        filename,
        pdfBufferUrl: blobUrl,
      })

      addNotice(notice)
      setUploadModalOpen(false)
      navigate(`/notice/${notice.id}`)
    } catch (err) {
      setError(err?.message || 'Failed to parse PDF notice.')
    } finally {
      setLoading(false)
      setStepLabel('')
    }
  }

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const buffer = await file.arrayBuffer()
    const blobUrl = URL.createObjectURL(file)
    await processPdf({ buffer, filename: file.name, blobUrl })
  }

  const handleTrySample = async () => {
    setLoading(true)
    setError('')
    try {
      setStepLabel('Loading ASMT-10 sample PDF...')
      const res = await fetch('/samples/asmt10_sample.pdf')
      if (!res.ok) throw new Error('Could not load sample PDF')
      const buffer = await res.arrayBuffer()
      await processPdf({
        buffer,
        filename: 'ASMT-10_27AAKCV4821M1Z6_FY2024-25.pdf',
        blobUrl: '/samples/asmt10_sample.pdf',
      })
    } catch (err) {
      setError(err?.message || 'Could not load sample notice.')
      setLoading(false)
      setStepLabel('')
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-[16px] font-semibold text-slate-900">Upload GST notice PDF</h2>
            <p className="text-[12.5px] text-slate-500 mt-0.5">
              Text is extracted locally with pdfjs-dist and structured via /api/extract
            </p>
          </div>
          <button
            type="button"
            onClick={() => !loading && setUploadModalOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div
            onClick={() => !loading && fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-200 hover:border-blue-400 hover:bg-blue-50/30 rounded-xl p-8 text-center transition-colors cursor-pointer"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="w-11 h-11 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
            </div>
            {loading ? (
              <div className="text-[13.5px] font-medium text-blue-700">{stepLabel}</div>
            ) : (
              <>
                <div className="text-[14px] font-semibold text-slate-800">
                  Click to choose a GST notice PDF
                </div>
                <p className="text-[12px] text-slate-500 mt-1">
                  Supports ASMT-10, DRC-01, DRC-01A, DRC-01C PDFs. Never invents missing fields.
                </p>
              </>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-[12.5px] text-red-700">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2 text-[12px] text-slate-500">
              <FileText className="w-4 h-4 text-slate-400" />
              <span>Don&apos;t have a PDF handy?</span>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleTrySample}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[13px] font-medium transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Try sample (ASMT-10)
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
