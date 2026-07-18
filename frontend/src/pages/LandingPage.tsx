import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Brain, Zap, Globe, BarChart3,
  ArrowRight, GitBranch, Map,
  MessageSquare, Sparkles, CheckCircle2
} from 'lucide-react'

const features = [
  { icon: Brain,        title: 'AI Document Understanding', desc: 'Deep semantic analysis, not just OCR — understand meaning, context, and relationships within documents.', color: '#6366f1' },
  { icon: GitBranch,   title: 'Knowledge Graph',           desc: 'Auto-extract entities, people, orgs, dates and build interactive relationship networks.', color: '#06b6d4' },
  { icon: Map,          title: 'AI Mind Maps',              desc: 'Generate hierarchical mind maps from research papers with expand/collapse and export.', color: '#8b5cf6' },
  { icon: MessageSquare,title: 'AI Q&A with Citations',     desc: 'Ask anything about your document and get precise answers with source citations.', color: '#10b981' },
  { icon: BarChart3,   title: 'Enterprise Analytics',      desc: 'Real-time document stats, OCR accuracy, entity distribution, and complexity analysis.', color: '#f59e0b' },
  { icon: Globe,        title: '100+ Language Support',     desc: 'Auto-detect and process documents in over 100 languages with AI translation.', color: '#f43f5e' },
]

const stats = [
  { value: '99.2%', label: 'OCR Accuracy' },
  { value: '< 3s',  label: 'Avg. Process Time' },
  { value: '50+',   label: 'File Formats' },
  { value: '8',     label: 'AI Modules' },
]

const highlights = [
  'PDF, DOCX, PPTX, Images & Scanned Docs',
  'Layout Detection: Tables, Charts, Signatures',
  'Semantic Search via FAISS vector store',
  'Gemini 1.5 Flash powered insights',
  'JWT authentication, production ready',
  'Vercel + Render deployment support',
]

export default function LandingPage() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-primary)' }}>
      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 flex items-center justify-between px-6 md:px-12 py-4"
        style={{ background: 'rgba(10,10,20,0.8)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #6366f1, #06b6d4)' }}>
            <Brain className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-white">DocMind AI</span>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/auth')} className="btn-secondary py-2 px-4 text-sm">Login</button>
          <button onClick={() => navigate('/auth')} className="btn-primary py-2 px-4 text-sm">Get Started</button>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 pb-24 px-6 md:px-12 overflow-hidden">
        {/* BG glows */}
        <div className="absolute top-0 left-1/3 w-96 h-96 rounded-full opacity-20 pointer-events-none"
          style={{ background: 'radial-gradient(circle, #6366f1 0%, transparent 70%)', filter: 'blur(60px)' }} />
        <div className="absolute top-40 right-1/4 w-64 h-64 rounded-full opacity-15 pointer-events-none"
          style={{ background: 'radial-gradient(circle, #06b6d4 0%, transparent 70%)', filter: 'blur(50px)' }} />

        <div className="max-w-5xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-6 text-xs font-medium"
            style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.3)', color: '#818cf8' }}
          >
            <Sparkles className="w-3 h-3" />
            Powered by Gemini 1.5 Flash · Sentence Transformers · spaCy
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="text-5xl md:text-7xl font-black leading-tight mb-6"
          >
            <span className="text-white">Understand Every</span>
            <br />
            <span className="text-gradient">Document with AI</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto mb-10"
          >
            DocMind AI goes beyond OCR. It extracts meaning, builds knowledge graphs, generates mind maps,
            answers questions with citations, and delivers enterprise-grade document intelligence.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            className="flex flex-wrap items-center justify-center gap-4"
          >
            <button onClick={() => navigate('/auth')} className="btn-primary text-base px-8 py-4 gap-2">
              Start Analyzing Free <ArrowRight className="w-5 h-5" />
            </button>
            <button onClick={() => navigate('/auth')} className="btn-secondary text-base px-8 py-4">
              View Demo
            </button>
          </motion.div>

          {/* Stats row */}
          <motion.div
            initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-16 max-w-2xl mx-auto"
          >
            {stats.map((s) => (
              <div key={s.label} className="glass-card p-4 text-center">
                <p className="text-2xl font-black text-gradient">{s.value}</p>
                <p className="text-xs text-slate-500 mt-1">{s.label}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Highlights banner */}
      <section className="py-6 overflow-hidden" style={{ borderTop: '1px solid rgba(255,255,255,0.05)', borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'rgba(99,102,241,0.04)' }}>
        <div className="flex gap-8 animate-[scroll_20s_linear_infinite] whitespace-nowrap">
          {[...highlights, ...highlights].map((h, i) => (
            <div key={i} className="inline-flex items-center gap-2 text-sm text-slate-400">
              <CheckCircle2 className="w-4 h-4 text-brand-400 flex-shrink-0" />
              {h}
            </div>
          ))}
        </div>
      </section>

      {/* Features grid */}
      <section className="py-24 px-6 md:px-12">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Everything you need to understand documents</h2>
            <p className="text-slate-400 max-w-xl mx-auto">8 AI modules working together to extract, analyze, and explain your documents.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                whileHover={{ y: -4 }}
                className="glass-card p-6 cursor-pointer group"
              >
                <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform"
                  style={{ background: `${f.color}20`, border: `1px solid ${f.color}30` }}>
                  <f.icon className="w-5 h-5" style={{ color: f.color }} />
                </div>
                <h3 className="font-semibold text-white mb-2">{f.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 text-center relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse at center, rgba(99,102,241,0.15) 0%, transparent 70%)' }} />
        <div className="relative max-w-2xl mx-auto">
          <h2 className="text-3xl md:text-5xl font-black text-white mb-4">
            Ready to unlock your documents?
          </h2>
          <p className="text-slate-400 mb-8">Start for free. No credit card required.</p>
          <button onClick={() => navigate('/auth')}
            className="btn-primary text-lg px-10 py-4 mx-auto">
            <Zap className="w-5 h-5" /> Launch DocMind AI
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 text-center text-xs text-slate-600"
        style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        © 2025 DocMind AI · Built with Gemini · React 19 · FastAPI
      </footer>
    </div>
  )
}
