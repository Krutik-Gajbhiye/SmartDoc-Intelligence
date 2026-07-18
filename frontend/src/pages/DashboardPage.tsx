import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  FileText, TrendingUp, Brain, Clock, Upload, ArrowRight,
  BarChart3, GitBranch, CheckCircle2, AlertCircle, Loader2,
  FilePlus, Zap, Star
} from 'lucide-react'
import { documentsApi, analyticsApi } from '../lib/api'
import { useAuthStore } from '../store/authStore'
import { useDocumentStore } from '../store/documentStore'

/* ── Mock data for demo mode ─────────────────────────────────────── */
const MOCK_DOCS = [
  { id: '1', filename: 'Research_Paper_ML.pdf',    file_type: 'pdf',  status: 'done',       created_at: new Date(Date.now()-3600000*2).toISOString(),  confidence: 0.97, word_count: 4200, tags:['AI','Research'] },
  { id: '2', filename: 'Annual_Report_2024.docx',  file_type: 'docx', status: 'done',       created_at: new Date(Date.now()-3600000*5).toISOString(),  confidence: 0.94, word_count: 8900, tags:['Finance','Report'] },
  { id: '3', filename: 'Contract_NDA_v2.pdf',      file_type: 'pdf',  status: 'done',       created_at: new Date(Date.now()-3600000*12).toISOString(), confidence: 0.91, word_count: 2100, tags:['Legal'] },
  { id: '4', filename: 'Presentation_Q4.pptx',    file_type: 'pptx', status: 'processing', created_at: new Date(Date.now()-3600000*0.5).toISOString(),confidence: 0,    word_count: 0,    tags:[] },
  { id: '5', filename: 'Invoice_Dec_2024.jpg',     file_type: 'image',status: 'done',       created_at: new Date(Date.now()-3600000*24).toISOString(), confidence: 0.88, word_count: 340,  tags:['Finance'] },
]

const MOCK_STATS = {
  total_documents: 47,
  processed_today: 8,
  avg_confidence:  0.93,
  total_entities:  312,
  processing_time: 2.4,
  top_types: [
    { type: 'PDF', count: 22 },
    { type: 'DOCX', count: 14 },
    { type: 'PPTX', count: 7 },
    { type: 'Image', count: 4 },
  ],
}

const typeColor: Record<string, string> = {
  pdf: '#f43f5e', docx: '#3b82f6', pptx: '#f59e0b',
  image: '#10b981', txt: '#8b5cf6', default: '#6366f1',
}

const statusIcon = {
  done:       <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />,
  processing: <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin" />,
  error:      <AlertCircle className="w-3.5 h-3.5 text-red-400" />,
  pending:    <Clock className="w-3.5 h-3.5 text-slate-400" />,
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  if (diff < 60000)   return 'Just now'
  if (diff < 3600000) return `${Math.floor(diff/60000)}m ago`
  if (diff < 86400000)return `${Math.floor(diff/3600000)}h ago`
  return `${Math.floor(diff/86400000)}d ago`
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const { documents, setDocuments } = useDocumentStore()
  const [stats, setStats] = useState(MOCK_STATS)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const [docsRes, statsRes] = await Promise.all([
          documentsApi.list(), analyticsApi.overview(),
        ])
        setDocuments(docsRes.data.documents || MOCK_DOCS)
        setStats(statsRes.data || MOCK_STATS)
      } catch {
        setDocuments(MOCK_DOCS as any)
        setStats(MOCK_STATS)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const docs = documents.length ? documents : MOCK_DOCS

  const statCards = [
    { icon: FileText,   label: 'Total Documents',  value: stats.total_documents, color: '#6366f1', sub: '+3 this week' },
    { icon: Zap,        label: 'Processed Today',  value: stats.processed_today, color: '#06b6d4', sub: 'Last 24 hours' },
    { icon: Star,       label: 'Avg. Confidence',  value: `${(stats.avg_confidence*100).toFixed(0)}%`, color: '#10b981', sub: 'OCR accuracy' },
    { icon: Brain,      label: 'Entities Found',   value: stats.total_entities,  color: '#f59e0b', sub: 'Across all docs' },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0] || 'User'} 👋
          </h2>
          <p className="text-slate-400 text-sm mt-1">Here's what's happening with your documents.</p>
        </div>
        <button onClick={() => navigate('/upload')} className="btn-primary gap-2">
          <FilePlus className="w-4 h-4" /> Upload Document
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="stat-card gradient-border"
          >
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center"
                style={{ background: `${s.color}18`, border: `1px solid ${s.color}30` }}>
                <s.icon className="w-4 h-4" style={{ color: s.color }} />
              </div>
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div>
              <p className="text-2xl font-black text-white">{s.value}</p>
              <p className="text-xs text-slate-500">{s.label}</p>
            </div>
            <p className="text-[10px] text-slate-600">{s.sub}</p>
          </motion.div>
        ))}
      </div>

      {/* Recent docs + Quick actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Recent documents */}
        <div className="lg:col-span-2 glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">Recent Documents</h3>
            <button onClick={() => navigate('/upload')} className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1">
              View all <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-3">
            {docs.slice(0, 5).map((doc: any, i) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.06 }}
                onClick={() => navigate(`/document/${doc.id}`)}
                className="flex items-center gap-3 p-3 rounded-xl cursor-pointer group transition-all"
                style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(99,102,241,0.06)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
              >
                {/* File type dot */}
                <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold"
                  style={{ background: `${typeColor[doc.file_type] || typeColor.default}15`, color: typeColor[doc.file_type] || typeColor.default, border: `1px solid ${typeColor[doc.file_type] || typeColor.default}25` }}>
                  {doc.file_type.toUpperCase().slice(0, 3)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-200 truncate group-hover:text-white transition-colors">{doc.filename}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    {statusIcon[doc.status as keyof typeof statusIcon]}
                    <span className="text-[10px] text-slate-500">{timeAgo(doc.created_at)}</span>
                    {doc.word_count > 0 && <span className="text-[10px] text-slate-600">{doc.word_count.toLocaleString()} words</span>}
                  </div>
                </div>
                {doc.confidence > 0 && (
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-bold" style={{ color: doc.confidence > 0.9 ? '#10b981' : '#f59e0b' }}>
                      {(doc.confidence * 100).toFixed(0)}%
                    </p>
                    <p className="text-[10px] text-slate-600">confidence</p>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>

        {/* Quick actions */}
        <div className="space-y-4">
          <div className="glass-card p-5">
            <h3 className="font-semibold text-white mb-4">Quick Actions</h3>
            <div className="space-y-2">
              {[
                { icon: Upload,     label: 'Upload Document',    sub: 'PDF, DOCX, PPTX, Images', color: '#6366f1', to: '/upload' },
                { icon: Brain,      label: 'AI Chat',            sub: 'Ask questions about docs',  color: '#06b6d4', to: '/chat/demo' },
                { icon: GitBranch,  label: 'Knowledge Graph',    sub: 'Explore entity networks',   color: '#8b5cf6', to: '/graph/demo' },
                { icon: BarChart3,  label: 'Analytics',          sub: 'View document insights',    color: '#10b981', to: '/analytics' },
              ].map((a) => (
                <button key={a.label} onClick={() => navigate(a.to)}
                  className="w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all group"
                  style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = `${a.color}30`)}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.04)')}
                >
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: `${a.color}15` }}>
                    <a.icon className="w-4 h-4" style={{ color: a.color }} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-200">{a.label}</p>
                    <p className="text-[10px] text-slate-500 truncate">{a.sub}</p>
                  </div>
                  <ArrowRight className="w-3 h-3 text-slate-600 ml-auto group-hover:text-slate-400 transition-colors" />
                </button>
              ))}
            </div>
          </div>

          {/* Doc type distribution */}
          <div className="glass-card p-5">
            <h3 className="font-semibold text-white mb-4 text-sm">Document Types</h3>
            <div className="space-y-2.5">
              {stats.top_types.map((t) => {
                const total = stats.top_types.reduce((s, x) => s + x.count, 0)
                const pct = Math.round((t.count / total) * 100)
                const color = typeColor[t.type.toLowerCase()] || '#6366f1'
                return (
                  <div key={t.type}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">{t.type}</span>
                      <span className="text-slate-500">{t.count} ({pct}%)</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}, ${color}88)` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
