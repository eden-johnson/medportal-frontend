import { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Upload, FileText, Download, Loader } from 'lucide-react'

export default function PDFUpload({ patientId }) {
  const { user } = useAuth()
  const [reports, setReports] = useState([])
  const [uploading, setUploading] = useState(false)
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const fileRef = useRef()
  const pid = patientId || user?.id

  const fetchReports = async () => {
    const { data } = await supabase.from('pdf_reports').select('*').eq('patient_id', pid).order('uploaded_at', { ascending: false })
    setReports(data || [])
  }

  useEffect(() => { if (pid) fetchReports() }, [pid])

  const handleUpload = async (e) => {
    e.preventDefault()
    const file = fileRef.current.files[0]
    if (!file) return
    if (!file.name.endsWith('.pdf')) { setError('Only PDF files allowed'); return }
    setUploading(true)
    setError('')
    try {
      const path = `${pid}/${Date.now()}_${file.name}`
      const { error: upErr } = await supabase.storage.from('reports').upload(path, file)
      if (upErr) throw upErr
      const { error: dbErr } = await supabase.from('pdf_reports').insert({
        patient_id: pid, filename: file.name, file_path: path, description
      })
      if (dbErr) throw dbErr
      fileRef.current.value = ''
      setDescription('')
      fetchReports()
    } catch (err) {
      setError(err.message || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleDownload = async (report) => {
    const { data } = await supabase.storage.from('reports').download(report.file_path)
    if (!data) return
    const url = URL.createObjectURL(data)
    const a = document.createElement('a')
    a.href = url; a.download = report.filename; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <form onSubmit={handleUpload} className="border-2 border-dashed border-slate-200 rounded-xl p-5 hover:border-sky-300 transition-colors">
        <div className="flex items-center gap-3 mb-3">
          <Upload size={18} className="text-slate-400" />
          <span className="text-sm font-medium text-slate-600">Upload PDF Report</span>
        </div>
        <div className="space-y-3">
          <input ref={fileRef} type="file" accept=".pdf" required
            className="text-sm text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-sky-50 file:text-sky-700 file:font-medium cursor-pointer" />
          <input type="text" value={description} onChange={e => setDescription(e.target.value)}
            placeholder="Description (e.g., Blood Test Results)"
            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-400" />
        </div>
        {error && <div className="text-xs text-red-600 mt-2">{error}</div>}
        <button type="submit" disabled={uploading}
          className="mt-3 flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
          {uploading ? <Loader size={13} className="animate-spin" /> : <Upload size={13} />}
          {uploading ? 'Uploading...' : 'Upload'}
        </button>
      </form>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-slate-700">Uploaded Reports ({reports.length})</h3>
        {reports.length === 0
          ? <div className="text-sm text-slate-400 py-4 text-center">No reports uploaded yet</div>
          : reports.map(r => (
            <div key={r.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
              <FileText size={16} className="text-sky-500 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-700 truncate">{r.filename}</div>
                {r.description && <div className="text-xs text-slate-400">{r.description}</div>}
                <div className="text-xs text-slate-400">{new Date(r.uploaded_at).toLocaleDateString()}</div>
              </div>
              <button onClick={() => handleDownload(r)} className="p-1.5 hover:bg-sky-50 rounded-lg text-sky-600 transition-colors">
                <Download size={14} />
              </button>
            </div>
          ))
        }
      </div>
    </div>
  )
}
