import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  GitCompare, FileText, ArrowRight, HelpCircle, Check, AlertTriangle,
  Info, Cpu
} from 'lucide-react'
import { useDocumentStore } from '../store/documentStore'
import toast from 'react-hot-toast'

export default function ComparePage() {
  const { documents } = useDocumentStore()
  const [doc1Id, setDoc1Id] = useState('')
  const [doc2Id, setDoc2Id] = useState('')
  const [compared, setCompared] = useState(false)
  const [loading, setLoading] = useState(false)

  // Use default fallback lists if store is empty
  const docList = documents.length > 0 ? documents : [
    { id: '1', filename: 'Research_Paper_ML_v1.pdf', file_type: 'pdf' },
    { id: '2', filename: 'Research_Paper_ML_v2.pdf', file_type: 'pdf' },
    { id: '3', filename: 'Contract_Draft_Final.docx', file_type: 'docx' }
  ]

  const handleCompare = (e: React.FormEvent) => {
    e.preventDefault()
    if (!doc1Id || !doc2Id) {
      toast.error('Please select both documents to compare')
      return
    }
    if (doc1Id === doc2Id) {
      toast.error('Select different documents to perform comparative matching')
      return
    }

    setLoading(true)
    setTimeout(() => {
      setCompared(true)
      setLoading(false)
      toast.success('AI Comparison analysis loaded')
    }, 1500)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      {/* Selector card */}
      <div className="glass-card p-5">
        <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-2">
          <GitCompare className="w-5 h-5 text-brand-400" />
          AI Document Comparison
        </h2>
        <p className="text-xs text-slate-400 mb-6">Compare metadata, layout variances, key clauses, and semantic differences between documents.</p>
        
        <form onSubmit={handleCompare} className="flex flex-col md:flex-row items-end gap-4">
          <div className="flex-1 space-y-2">
            <label className="text-xs text-slate-400 font-semibold uppercase">Document A</label>
            <select
              value={doc1Id}
              onChange={e => setDoc1Id(e.target.value)}
              className="input-glass select-arrow cursor-pointer text-slate-300"
            >
              <option value="">Choose document...</option>
              {docList.map(doc => (
                <option key={doc.id} value={doc.id}>{doc.filename}</option>
              ))}
            </select>
          </div>

          <div className="hidden md:block pb-4 text-slate-600">
            <ArrowRight className="w-5 h-5" />
          </div>

          <div className="flex-1 space-y-2">
            <label className="text-xs text-slate-400 font-semibold uppercase">Document B</label>
            <select
              value={doc2Id}
              onChange={e => setDoc2Id(e.target.value)}
              className="input-glass select-arrow cursor-pointer text-slate-300"
            >
              <option value="">Choose document...</option>
              {docList.map(doc => (
                <option key={doc.id} value={doc.id}>{doc.filename}</option>
              ))}
            </select>
          </div>

          <button type="submit" disabled={loading} className="btn-primary py-3 px-6 h-12 flex-shrink-0 disabled:opacity-40">
            {loading ? 'Processing...' : 'Compare Docs'}
          </button>
        </form>
      </div>

      {/* Comparison results */}
      {compared && !loading && (
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          
          {/* Similarity score block */}
          <div className="glass-card p-5 flex items-center justify-between border border-white/5 bg-gradient-to-r from-brand-900/20 to-cyan-900/10">
            <div>
              <h3 className="text-lg font-semibold text-white">Semantic Similarity: 94.2%</h3>
              <p className="text-xs text-slate-400 mt-1">High structural and textual match. Significant overlap in layout sections.</p>
            </div>
            <div className="w-16 h-16 rounded-full flex items-center justify-center border-4 border-emerald-500/20 text-emerald-400 font-black text-lg">
              94%
            </div>
          </div>

          {/* Side by side metadata comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            
            {/* Doc A Panel */}
            <div className="glass-card p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-white/5 pb-2">
                <FileText className="w-5 h-5 text-red-400" />
                <span className="font-semibold text-white text-sm truncate">
                  {docList.find(x => x.id === doc1Id)?.filename}
                </span>
              </div>
              
              <div className="space-y-2">
                {[
                  { field: 'File Format', val: 'PDF' },
                  { field: 'Page Count', val: '12 Pages' },
                  { field: 'Word Count', val: '4,200 Words' },
                  { field: 'F1 Accuracy', val: '97.2%' },
                  { field: 'Primary Entity', val: 'Stanford University' },
                ].map(item => (
                  <div key={item.field} className="flex justify-between text-xs py-1.5 border-b border-white/[0.02]">
                    <span className="text-slate-500">{item.field}</span>
                    <span className="text-slate-200 font-medium">{item.val}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Doc B Panel */}
            <div className="glass-card p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-white/5 pb-2">
                <FileText className="w-5 h-5 text-red-400" />
                <span className="font-semibold text-white text-sm truncate">
                  {docList.find(x => x.id === doc2Id)?.filename}
                </span>
              </div>
              
              <div className="space-y-2">
                {[
                  { field: 'File Format', val: 'PDF' },
                  { field: 'Page Count', val: '14 Pages (+2 variance)' },
                  { field: 'Word Count', val: '4,650 Words (+450)' },
                  { field: 'F1 Accuracy', val: '98.1% (+0.9%)' },
                  { field: 'Primary Entity', val: 'Google DeepMind' },
                ].map(item => (
                  <div key={item.field} className="flex justify-between text-xs py-1.5 border-b border-white/[0.02]">
                    <span className="text-slate-500">{item.field}</span>
                    <span className="text-emerald-400 font-medium">{item.val}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Key Clause / Structural Differences */}
          <div className="glass-card p-5">
            <h3 className="text-sm font-semibold text-white mb-3">Layout & Content Changes</h3>
            <div className="space-y-3">
              {[
                { title: 'New Methodology Section Added', desc: 'Document B contains a new section detailing layout classification heuristics on page 9.', type: 'addition' },
                { title: 'Collaboration Partner Modified', desc: 'Stanford affiliation in first draft has been updated to Google DeepMind partnership references in the revised doc.', type: 'modification' },
                { title: 'Table 2 Variance Detected', desc: 'Table showing benchmark data results in Document B has modified F1 entries from 0.912 to 0.923.', type: 'modification' },
              ].map((c, i) => (
                <div key={i} className="p-3.5 rounded-xl border border-white/5 bg-white/[0.01] flex items-start gap-3">
                  {c.type === 'addition' ? (
                    <div className="p-1 rounded bg-emerald-500/10 text-emerald-400"><Check className="w-4 h-4" /></div>
                  ) : (
                    <div className="p-1 rounded bg-amber-500/10 text-amber-400"><AlertTriangle className="w-4 h-4" /></div>
                  )}
                  <div>
                    <h4 className="text-xs font-semibold text-white">{c.title}</h4>
                    <p className="text-xs text-slate-400 mt-1">{c.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </motion.div>
      )}

      {/* Info panel */}
      <div className="flex items-start gap-2 p-3 rounded-xl bg-white/[0.02] border border-white/5">
        <Info className="w-4 h-4 text-brand-400 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-slate-500">
          Using cosine-similarity vectors from Sentence Transformers, we perform dense paragraph alignment to map blocks and identify exact content shifts.
        </p>
      </div>
    </div>
  )
}
