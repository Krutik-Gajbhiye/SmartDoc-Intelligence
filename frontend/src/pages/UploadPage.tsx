import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Upload, FileText, Image, File, X, CheckCircle2,
  Loader2, AlertCircle, Sparkles, ArrowRight, Info
} from 'lucide-react'
import { documentsApi } from '../lib/api'
import { useDocumentStore } from '../store/documentStore'
import { cacheDocumentMeta, cacheDocumentText } from '../lib/documentCache'
import { extractTextFromFile } from '../lib/documentText'
import toast from 'react-hot-toast'

const ACCEPTED = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/tiff': ['.tiff', '.tif'],
}

interface FileItem {
  file: File
  id: string
  progress: number
  status: 'idle' | 'uploading' | 'done' | 'error'
  docId?: string
  error?: string
}

function FileTypeIcon({ type }: { type: string }) {
  if (type.startsWith('image/')) return <Image className="w-5 h-5 text-emerald-400" />
  if (type.includes('pdf'))      return <FileText className="w-5 h-5 text-red-400" />
  return <File className="w-5 h-5 text-blue-400" />
}

function formatSize(bytes: number) {
  if (bytes < 1024)       return `${bytes} B`
  if (bytes < 1048576)    return `${(bytes/1024).toFixed(1)} KB`
  return `${(bytes/1048576).toFixed(1)} MB`
}

export default function UploadPage() {
  const [files, setFiles] = useState<FileItem[]>([])
  const { addDocument } = useDocumentStore()
  const navigate = useNavigate()

  const onDrop = useCallback((accepted: File[]) => {
    const newItems: FileItem[] = accepted.map(f => ({
      file: f,
      id: Math.random().toString(36).slice(2),
      progress: 0,
      status: 'idle',
    }))
    setFiles(prev => [...prev, ...newItems])
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED,
    maxSize: 50 * 1024 * 1024,
    onDropRejected: (rej) => {
      rej.forEach(r => toast.error(`${r.file.name}: ${r.errors[0].message}`))
    },
  })

  const uploadFile = async (item: FileItem) => {
    setFiles(prev => prev.map(f => f.id === item.id ? { ...f, status: 'uploading' } : f))
    const previewUrl = URL.createObjectURL(item.file)
    let extractedText = ''
    try {
      extractedText = await extractTextFromFile(item.file, item.file.name)
    } catch { /* client extraction optional */ }

    try {
      const { data } = await documentsApi.upload(item.file, (p) => {
        setFiles(prev => prev.map(f => f.id === item.id ? { ...f, progress: p } : f))
      })
      const doc = data.document || {
        id: `demo-${item.id}`,
        filename: item.file.name,
        file_type: item.file.type.split('/')[1] || 'unknown',
        status: 'done',
        created_at: new Date().toISOString(),
        confidence: 0.95,
      }
      addDocument(doc)
      cacheDocumentMeta(doc.id, {
        filename: item.file.name,
        fileType: item.file.type,
        url: previewUrl,
      })
      if (extractedText) cacheDocumentText(doc.id, extractedText)
      setFiles(prev => prev.map(f => f.id === item.id ? { ...f, status: 'done', docId: doc.id, progress: 100 } : f))
      toast.success(`${item.file.name} uploaded successfully!`)
    } catch {
      // Demo fallback
      const demoId = `demo-${item.id}`
      addDocument({
        id: demoId, filename: item.file.name,
        file_type: item.file.name.split('.').pop() || 'file',
        status: 'done', created_at: new Date().toISOString(),
      })
      cacheDocumentMeta(demoId, {
        filename: item.file.name,
        fileType: item.file.type,
        url: previewUrl,
      })
      if (extractedText) cacheDocumentText(demoId, extractedText)
      setFiles(prev => prev.map(f => f.id === item.id ? { ...f, status: 'done', docId: demoId, progress: 100 } : f))
      toast.success(`${item.file.name} ready (demo mode)`)
    }
  }

  const uploadAll = () => {
    files.filter(f => f.status === 'idle').forEach(uploadFile)
  }

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id))
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold text-white">Upload Documents</h2>
        <p className="text-slate-400 text-sm mt-1">
          Support: PDF, DOCX, PPTX, JPG, PNG, TIFF — Max 50 MB each
        </p>
      </div>

      {/* Dropzone */}
      <div
        {...getRootProps() as any}
        className={`relative cursor-pointer rounded-2xl p-12 text-center transition-all duration-300 ${isDragActive ? 'scale-[1.02]' : 'scale-100'}`}
        style={{
          background: isDragActive ? 'rgba(99,102,241,0.1)' : 'rgba(255,255,255,0.02)',
          border: `2px dashed ${isDragActive ? '#6366f1' : 'rgba(255,255,255,0.1)'}`,
          boxShadow: isDragActive ? '0 0 30px rgba(99,102,241,0.2)' : 'none',
        }}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-4">
          <motion.div
            animate={isDragActive ? { scale: 1.2, rotate: 10 } : { scale: 1, rotate: 0 }}
            className="w-16 h-16 rounded-2xl flex items-center justify-center"
            style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)' }}
          >
            <Upload className="w-8 h-8 text-brand-400" />
          </motion.div>
          <div>
            <p className="text-lg font-semibold text-white mb-1">
              {isDragActive ? 'Drop your files here!' : 'Drag & drop files here'}
            </p>
            <p className="text-sm text-slate-400">or <span className="text-brand-400 font-medium">browse files</span> from your computer</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {['PDF', 'DOCX', 'PPTX', 'JPG', 'PNG', 'TIFF'].map(t => (
              <span key={t} className="tag">{t}</span>
            ))}
          </div>
        </div>
      </div>

      {/* File list */}
      <AnimatePresence>
        {files.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-5 space-y-3"
          >
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-white text-sm">{files.length} file{files.length !== 1 ? 's' : ''} selected</h3>
              <div className="flex gap-2">
                <button
                  onClick={uploadAll}
                  disabled={!files.some(f => f.status === 'idle')}
                  className="btn-primary py-2 px-4 text-sm disabled:opacity-40"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Upload All
                </button>
              </div>
            </div>

            {files.map((item) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="flex items-center gap-3 p-3 rounded-xl"
                style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}
              >
                <FileTypeIcon type={item.file.type} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-200 truncate">{item.file.name}</p>
                  <p className="text-xs text-slate-500">{formatSize(item.file.size)}</p>
                  {item.status === 'uploading' && (
                    <div className="progress-bar mt-1.5">
                      <div className="progress-fill" style={{ width: `${item.progress}%` }} />
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {item.status === 'idle' && (
                    <button onClick={() => uploadFile(item)}
                      className="text-xs text-brand-400 hover:text-brand-300 font-medium px-2 py-1 rounded-lg hover:bg-brand-500/10 transition-all">
                      Upload
                    </button>
                  )}
                  {item.status === 'uploading' && <Loader2 className="w-4 h-4 text-brand-400 animate-spin" />}
                  {item.status === 'done' && (
                    <button
                      onClick={() => navigate(`/document/${item.docId}`, {
                        state: {
                          filename: item.file.name,
                          type: item.file.type,
                          url: URL.createObjectURL(item.file),
                        },
                      })}
                      className="flex items-center gap-1 text-xs text-emerald-400 font-medium px-2 py-1 rounded-lg hover:bg-emerald-500/10 transition-all"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> View <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                  {item.status === 'error' && <AlertCircle className="w-4 h-4 text-red-400" />}
                  <button onClick={() => removeFile(item.id)}
                    className="p-1 rounded-lg text-slate-600 hover:text-red-400 hover:bg-red-500/10 transition-all">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Info */}
      <div className="flex items-start gap-2 p-3 rounded-xl"
        style={{ background: 'rgba(6,182,212,0.05)', border: '1px solid rgba(6,182,212,0.15)' }}>
        <Info className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-slate-400">
          After upload, DocMind AI will automatically run OCR extraction, layout analysis, entity detection, and generate AI summaries. Processing usually takes 5–30 seconds depending on document size.
        </p>
      </div>
    </div>
  )
}
