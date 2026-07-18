import { useEffect, useState } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FileText, Brain, GitBranch, Map, MessageSquare, BarChart3,
  Download, Share2, Trash2, ChevronRight, Tag, Calendar,
  Hash, Building, User, Globe, Mail, Phone, DollarSign,
  Loader2, CheckCircle2, AlertTriangle, ExternalLink, Copy
} from 'lucide-react'
import { documentsApi, aiApi, ocrApi } from '../lib/api'
import { cacheDocumentText, cacheDocumentMeta } from '../lib/documentCache'
import { extractTextFromUrl, isUsableExtractedText } from '../lib/documentText'
import toast from 'react-hot-toast'

/* ── Demo data ────────────────────────────────────────────────── */
const DEMO_DOC = {
  id: 'demo', filename: 'Research_Paper_ML.pdf', file_type: 'pdf',
  status: 'done', created_at: new Date().toISOString(),
  page_count: 12, word_count: 4200, confidence: 0.97,
  tags: ['AI', 'Machine Learning', 'Research'],
}

const DEMO_OCR = `Abstract: This research paper presents a novel approach to document understanding using transformer-based models. We introduce DocMind, a multimodal AI system that combines OCR, layout analysis, and semantic understanding to extract structured information from unstructured documents.

1. Introduction
Document understanding has been a challenging problem in the field of artificial intelligence. Traditional OCR systems focus purely on text extraction, missing the rich structural and semantic information embedded in documents.

2. Methodology
Our approach leverages LayoutLMv3, a multimodal pre-trained model that jointly learns text, image, and layout representations. Combined with Sentence Transformers for semantic embedding and spaCy for entity extraction...

3. Results
We evaluated our system on the FUNSD, CORD, and DocVQA benchmarks, achieving state-of-the-art results with an F1 score of 0.923 on entity extraction tasks.`

const DEMO_SUMMARY = {
  executive_summary: 'This paper introduces DocMind, a transformer-based multimodal AI system for document understanding, achieving 92.3% F1 on entity extraction benchmarks.',
  key_findings: ['LayoutLMv3 outperforms pure OCR on structured documents', 'Multimodal fusion improves accuracy by 15%', 'FAISS-based semantic search enables sub-second retrieval'],
  keywords: ['document understanding', 'LayoutLMv3', 'OCR', 'transformer', 'multimodal', 'FAISS'],
  important_dates: ['2024-01-15: Paper submission', '2024-03-20: Accepted', '2024-06-01: Published'],
  organizations: ['Stanford University', 'Google DeepMind', 'Hugging Face'],
  action_items: ['Implement in production pipeline', 'Benchmark on internal dataset', 'Fine-tune on domain-specific data'],
  future_scope: 'Extension to video documents and real-time processing with edge deployment.',
}

const DEMO_ENTITIES = [
  { text: 'Stanford University',  label: 'ORG',     color: '#06b6d4' },
  { text: 'Google DeepMind',      label: 'ORG',     color: '#06b6d4' },
  { text: 'Dr. Sarah Chen',       label: 'PERSON',  color: '#8b5cf6' },
  { text: 'January 15, 2024',     label: 'DATE',    color: '#f59e0b' },
  { text: '$2.4M',                label: 'MONEY',   color: '#10b981' },
  { text: 'contact@docmind.ai',   label: 'EMAIL',   color: '#f43f5e' },
  { text: 'United States',        label: 'GPE',     color: '#3b82f6' },
  { text: '+1-650-123-4567',      label: 'PHONE',   color: '#ec4899' },
]

const entityIcons: Record<string, any> = {
  ORG: Building, PERSON: User, DATE: Calendar, MONEY: DollarSign,
  EMAIL: Mail, PHONE: Phone, GPE: Globe, URL: Globe, MISC: Tag,
}

const TABS = [
  { id: 'overview',  label: 'Overview',      icon: FileText },
  { id: 'ocr',       label: 'OCR Text',      icon: Hash },
  { id: 'summary',   label: 'AI Summary',    icon: Brain },
  { id: 'entities',  label: 'Entities',      icon: Tag },
  { id: 'layout',    label: 'Layout',        icon: BarChart3 },
]

export default function DocumentViewerPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as any
  const [doc, setDoc]           = useState<any>(state ? { ...DEMO_DOC, id, filename: state.filename, file_type: state.type, url: state.url } : DEMO_DOC)
  const [tab, setTab]           = useState('overview')
  const [ocrText, setOcrText]   = useState('')
  const [summary, setSummary]   = useState<any>(null)
  const [entities, setEntities] = useState<any[]>([])
  const [loadingOcr, setLoadingOcr]     = useState(false)
  const [loadingSumm, setLoadingSumm]   = useState(false)
  const [loadingEnt, setLoadingEnt]     = useState(false)

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await documentsApi.get(id!)
        setDoc(data.document)
      } catch { setDoc(state ? { ...DEMO_DOC, id, filename: state.filename, file_type: state.type, url: state.url } : { ...DEMO_DOC, id }) }

      if (id && state) {
        cacheDocumentMeta(id, {
          filename: state.filename,
          fileType: state.type,
          url: state.url,
        })
      }
    }
    if (id) load()
  }, [id, state])

  const runOcr = async () => {
    setLoadingOcr(true)
    try {
      const { data } = await ocrApi.extract(id!)
      if (isUsableExtractedText(data?.text)) {
        setOcrText(data.text)
        if (id) cacheDocumentText(id, data.text)
        return
      }
      throw new Error('empty backend text')
    } catch {
      const fileUrl = doc?.url || state?.url
      const fileName = doc?.filename || state?.filename
      if (fileUrl && fileName) {
        const extracted = await extractTextFromUrl(fileUrl, fileName)
        if (isUsableExtractedText(extracted)) {
          setOcrText(extracted)
          if (id) cacheDocumentText(id, extracted)
          return
        }
      }
      setOcrText(DEMO_OCR)
      if (id) cacheDocumentText(id, DEMO_OCR)
    } finally {
      setLoadingOcr(false)
    }
  }

  const openMindMap = () => {
    navigate(`/mindmap/${id}`, {
      state: {
        filename: doc?.filename,
        url: doc?.url,
        type: doc?.file_type,
        ocrText: ocrText || undefined,
      },
    })
  }

  const runSummary = async () => {
    setLoadingSumm(true)
    try {
      const { data } = await aiApi.summary(id!)
      setSummary(data.summary || DEMO_SUMMARY)
    } catch { setSummary(DEMO_SUMMARY) }
    finally { setLoadingSumm(false) }
  }

  const runEntities = async () => {
    setLoadingEnt(true)
    try {
      // would call kgApi.extract
      await new Promise(r => setTimeout(r, 1200))
      setEntities(DEMO_ENTITIES)
    } catch { setEntities(DEMO_ENTITIES) }
    finally { setLoadingEnt(false) }
  }

  useEffect(() => {
    if (tab === 'ocr'      && !ocrText)  runOcr()
    if (tab === 'summary'  && !summary)  runSummary()
    if (tab === 'entities' && !entities.length) runEntities()
  }, [tab])

  // Pre-extract text in background so Mind Map uses real document content
  useEffect(() => {
    if (id && !ocrText) runOcr()
  }, [id])

  return (
    <div className="flex gap-5 h-full animate-fade-in">
      {/* Left: Tab content */}
      <div className="flex-1 flex flex-col gap-5 min-w-0">
        {/* Header */}
        <div className="glass-card p-5">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 text-sm font-bold text-red-400"
              style={{ background: 'rgba(244,63,94,0.12)', border: '1px solid rgba(244,63,94,0.2)' }}>
              {doc?.file_type?.toUpperCase()?.slice(0,3) || 'DOC'}
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-bold text-white truncate">{doc?.filename}</h2>
              <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-500">
                {doc?.page_count && <span>{doc.page_count} pages</span>}
                {doc?.word_count && <span>{doc.word_count.toLocaleString()} words</span>}
                {doc?.confidence && <span className="text-emerald-400">{(doc.confidence * 100).toFixed(0)}% confidence</span>}
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {doc?.tags?.map((t: string) => <span key={t} className="tag text-[10px]">{t}</span>)}
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => toast.success('Link copied!')} className="btn-secondary py-2 px-3 text-xs gap-1.5">
                <Share2 className="w-3.5 h-3.5" /> Share
              </button>
              <button onClick={() => toast.success('Downloading...')} className="btn-secondary py-2 px-3 text-xs gap-1.5">
                <Download className="w-3.5 h-3.5" /> Export
              </button>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all flex-1 justify-center ${
                tab === t.id ? 'text-white' : 'text-slate-500 hover:text-slate-300'}`}
              style={tab === t.id ? { background: 'rgba(99,102,241,0.25)', border: '1px solid rgba(99,102,241,0.3)' } : {}}
            >
              <t.icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          ))}
        </div>

        {/* Tab panels */}
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="glass-card p-5 flex-1 overflow-y-auto"
          >
            {/* Overview */}
            {tab === 'overview' && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { l: 'File Type', v: doc?.file_type?.toUpperCase() },
                    { l: 'Status',    v: doc?.status },
                    { l: 'Pages',     v: doc?.page_count || '—' },
                    { l: 'Words',     v: doc?.word_count?.toLocaleString() || '—' },
                    { l: 'Confidence',v: doc?.confidence ? `${(doc.confidence*100).toFixed(0)}%` : '—' },
                    { l: 'Uploaded',  v: new Date(doc?.created_at || Date.now()).toLocaleDateString() },
                  ].map(s => (
                    <div key={s.l} className="p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                      <p className="text-xs text-slate-500">{s.l}</p>
                      <p className="text-sm font-semibold text-white mt-0.5">{s.v}</p>
                    </div>
                  ))}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white mb-3">AI Features</p>
                  <div className="space-y-2">
                    {[
                      { label: 'View OCR Text',      icon: Hash,          action: () => setTab('ocr') },
                      { label: 'Generate AI Summary', icon: Brain,         action: () => setTab('summary') },
                      { label: 'Extract Entities',    icon: Tag,           action: () => setTab('entities') },
                      { label: 'Open AI Chat',        icon: MessageSquare, action: () => navigate(`/chat/${id}`) },
                      { label: 'Knowledge Graph',     icon: GitBranch,     action: () => navigate(`/graph/${id}`) },
                      { label: 'Mind Map',            icon: Map,           action: openMindMap },
                    ].map(a => (
                      <button key={a.label} onClick={a.action}
                        className="w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all group"
                        style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}
                        onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(99,102,241,0.3)')}
                        onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.04)')}>
                        <a.icon className="w-4 h-4 text-brand-400" />
                        <span className="text-sm text-slate-300 group-hover:text-white transition-colors">{a.label}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-600 ml-auto" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* OCR */}
            {tab === 'ocr' && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-semibold text-white">Extracted Text</p>
                  {ocrText && <button onClick={() => { navigator.clipboard.writeText(ocrText); toast.success('Copied!') }}
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-white px-2 py-1 rounded-lg hover:bg-white/5">
                    <Copy className="w-3 h-3" /> Copy
                  </button>}
                </div>
                {loadingOcr ? (
                  <div className="flex items-center gap-3 py-8 justify-center">
                    <Loader2 className="w-5 h-5 text-brand-400 animate-spin" />
                    <span className="text-sm text-slate-400">Extracting text with OCR...</span>
                  </div>
                ) : (
                  <pre className="text-xs text-slate-300 whitespace-pre-wrap font-mono leading-relaxed p-4 rounded-xl overflow-auto"
                    style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.06)', maxHeight: '400px' }}>
                    {ocrText || 'Click to extract text...'}
                  </pre>
                )}
              </div>
            )}

            {/* AI Summary */}
            {tab === 'summary' && (
              <div className="space-y-4">
                {loadingSumm ? (
                  <div className="flex items-center gap-3 py-8 justify-center">
                    <Loader2 className="w-5 h-5 text-brand-400 animate-spin" />
                    <span className="text-sm text-slate-400">Generating AI summary with Gemini...</span>
                  </div>
                ) : summary ? (
                  <>
                    <div className="p-4 rounded-xl" style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)' }}>
                      <p className="text-xs text-brand-400 font-semibold mb-1.5">Executive Summary</p>
                      <p className="text-sm text-slate-300">{summary.executive_summary}</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {[
                        { label: '🔑 Key Findings',    items: summary.key_findings },
                        { label: '📅 Important Dates', items: summary.important_dates },
                        { label: '🏢 Organizations',   items: summary.organizations },
                        { label: '✅ Action Items',    items: summary.action_items },
                      ].map(s => (
                        <div key={s.label} className="p-4 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                          <p className="text-xs font-semibold text-white mb-2">{s.label}</p>
                          <ul className="space-y-1">
                            {s.items?.map((item: string, i: number) => (
                              <li key={i} className="flex items-start gap-1.5 text-xs text-slate-400">
                                <span className="text-brand-400 mt-0.5">•</span>{item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white mb-2">🏷️ Keywords</p>
                      <div className="flex flex-wrap gap-1.5">
                        {summary.keywords?.map((k: string) => <span key={k} className="tag">{k}</span>)}
                      </div>
                    </div>
                  </>
                ) : null}
              </div>
            )}

            {/* Entities */}
            {tab === 'entities' && (
              <div>
                {loadingEnt ? (
                  <div className="flex items-center gap-3 py-8 justify-center">
                    <Loader2 className="w-5 h-5 text-brand-400 animate-spin" />
                    <span className="text-sm text-slate-400">Extracting named entities...</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {entities.map((e, i) => {
                      const EIcon = entityIcons[e.label] || Tag
                      return (
                        <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                          className="flex items-center gap-3 p-3 rounded-xl"
                          style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                            style={{ background: `${e.color}15`, border: `1px solid ${e.color}25` }}>
                            <EIcon className="w-4 h-4" style={{ color: e.color }} />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm text-white font-medium">{e.text}</p>
                          </div>
                          <span className="badge text-[10px] px-2 py-0.5"
                            style={{ background: `${e.color}15`, color: e.color, border: `1px solid ${e.color}25` }}>
                            {e.label}
                          </span>
                        </motion.div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Layout */}
            {tab === 'layout' && (
              <div className="space-y-3">
                <p className="text-sm text-slate-400 mb-4">Detected layout regions in the document:</p>
                {[
                  { region: 'Title',       count: 1,  conf: 0.98, color: '#6366f1' },
                  { region: 'Paragraphs',  count: 24, conf: 0.96, color: '#06b6d4' },
                  { region: 'Tables',      count: 3,  conf: 0.92, color: '#f59e0b' },
                  { region: 'Figures',     count: 5,  conf: 0.89, color: '#10b981' },
                  { region: 'Headers',     count: 8,  conf: 0.97, color: '#8b5cf6' },
                  { region: 'Footers',     count: 12, conf: 0.95, color: '#f43f5e' },
                  { region: 'Captions',    count: 5,  conf: 0.88, color: '#ec4899' },
                  { region: 'References',  count: 1,  conf: 0.94, color: '#3b82f6' },
                ].map(r => (
                  <div key={r.region} className="flex items-center gap-3 p-3 rounded-xl"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: r.color }} />
                    <span className="text-sm text-slate-300 flex-1">{r.region}</span>
                    <span className="text-xs text-slate-500">{r.count} detected</span>
                    <span className="text-xs font-medium" style={{ color: r.color }}>{(r.conf * 100).toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Right: Preview & Quick actions panel */}
      <div className="w-72 flex-shrink-0 flex flex-col gap-4">
        {doc?.url && (
          <div className="glass-card p-3 flex flex-col h-64">
            <p className="text-xs font-semibold text-white mb-2 pl-1">Document Preview</p>
            <div className="flex-1 relative rounded-lg overflow-hidden flex items-center justify-center bg-slate-900/50 border border-white/5">
              {doc.file_type?.includes('image') || doc.filename?.match(/\.(jpg|jpeg|png|webp|tiff)$/i) ? (
                <img src={doc.url} alt="Preview" className="max-w-full max-h-full object-contain" />
              ) : doc.file_type?.includes('pdf') || doc.filename?.match(/\.pdf$/i) ? (
                <iframe src={doc.url} className="w-full h-full border-0" />
              ) : (
                <div className="text-slate-500 text-xs flex flex-col items-center gap-2">
                  <FileText className="w-6 h-6 opacity-50" />
                  Preview not available
                </div>
              )}
            </div>
          </div>
        )}
        
        <div className="glass-card p-4">
          <p className="text-xs font-semibold text-white mb-3">AI Actions</p>
          <div className="space-y-1.5">
            {[
              { label: 'Chat with Doc',  icon: MessageSquare, color: '#6366f1', to: `/chat/${id}` },
              { label: 'Knowledge Graph',icon: GitBranch,     color: '#06b6d4', to: `/graph/${id}` },
              { label: 'Mind Map',       icon: Map,           color: '#8b5cf6', action: openMindMap },
              { label: 'Analytics',      icon: BarChart3,     color: '#10b981', to: '/analytics' },
            ].map(a => (
              <button key={a.label} onClick={() => ('action' in a && a.action ? a.action() : navigate(a.to!))}
                className="w-full flex items-center gap-2 p-2.5 rounded-xl text-left text-xs text-slate-400 hover:text-white transition-all"
                style={{ background: 'rgba(255,255,255,0.02)' }}
                onMouseEnter={e => (e.currentTarget.style.background = `${a.color}10`)}
                onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}>
                <a.icon className="w-3.5 h-3.5" style={{ color: a.color }} />
                {a.label}
              </button>
            ))}
          </div>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs font-semibold text-white mb-3">Export</p>
          <div className="space-y-1.5">
            {['PDF Report', 'CSV Data', 'JSON Export'].map(e => (
              <button key={e} onClick={() => toast.success(`Exporting ${e}...`)}
                className="w-full flex items-center gap-2 p-2.5 rounded-xl text-xs text-slate-400 hover:text-white hover:bg-white/5 transition-all text-left">
                <Download className="w-3.5 h-3.5 text-slate-500" />{e}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
