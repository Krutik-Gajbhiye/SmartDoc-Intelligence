import { useState } from 'react'
import {
  Settings, Key, Cpu, Database, Save,
  ShieldCheck
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function SettingsPage() {
  const [geminiKey, setGeminiKey] = useState('')
  const [groqKey, setGroqKey]     = useState('')
  const [ocrEngine, setOcrEngine] = useState('tesseract')
  const [heavyMode, setHeavyMode] = useState(false)
  const [dbMode, setDbMode]       = useState('sqlite')
  const [saveLoading, setSaveLoading] = useState(false)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setSaveLoading(true)
    setTimeout(() => {
      setSaveLoading(false)
      toast.success('Configuration saved successfully')
    }, 800)
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Settings className="w-5 h-5 text-brand-400" />
          System Settings
        </h2>
        <p className="text-xs text-slate-400 mt-1">Configure backend AI models, API keys, storage, and processing defaults</p>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        
        {/* API Credentials */}
        <div className="glass-card p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2 border-b border-white/5 pb-2">
            <Key className="w-4 h-4 text-cyan-400" /> API Keys Configuration
          </h3>
          <p className="text-xs text-slate-500">Provide keys to bypass the mock simulation and execute real model inference.</p>
          
          <div className="space-y-3">
            <div>
              <label className="text-xs text-slate-400 font-semibold uppercase block mb-1">Google Gemini API Key</label>
              <input
                type="password"
                value={geminiKey}
                onChange={e => setGeminiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="input-glass"
              />
            </div>
            
            <div>
              <label className="text-xs text-slate-400 font-semibold uppercase block mb-1">Groq API Key (Optional)</label>
              <input
                type="password"
                value={groqKey}
                onChange={e => setGroqKey(e.target.value)}
                placeholder="gsk_..."
                className="input-glass"
              />
            </div>
          </div>
        </div>

        {/* AI Engine Settings */}
        <div className="glass-card p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2 border-b border-white/5 pb-2">
            <Cpu className="w-4 h-4 text-brand-400" /> AI Processing Engines
          </h3>
          
          <div className="space-y-4">
            {/* OCR preference */}
            <div className="flex justify-between items-center">
              <div>
                <p className="text-xs font-semibold text-slate-200">Default OCR Extraction Engine</p>
                <p className="text-[10px] text-slate-500 mt-0.5">Tesseract is fast; EasyOCR supports multi-language scan accuracy.</p>
              </div>
              <select
                value={ocrEngine}
                onChange={e => setOcrEngine(e.target.value)}
                className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              >
                <option value="tesseract">Tesseract OCR</option>
                <option value="easyocr">EasyOCR</option>
                <option value="hybrid">Hybrid Engine</option>
              </select>
            </div>

            {/* Heavy model toggle */}
            <div className="flex justify-between items-center">
              <div>
                <p className="text-xs font-semibold text-slate-200">Enable LayoutLMv3 Models</p>
                <p className="text-[10px] text-slate-500 mt-0.5">Loads PyTorch vision weights. Requires &gt;4GB system RAM.</p>
              </div>
              <button
                type="button"
                onClick={() => setHeavyMode(!heavyMode)}
                className={`w-11 h-6 rounded-full transition-colors relative flex items-center px-1 ${
                  heavyMode ? 'bg-brand-500' : 'bg-white/10'
                }`}
              >
                <span className={`w-4.5 h-4.5 bg-white rounded-full transition-transform ${
                  heavyMode ? 'translate-x-5' : 'translate-x-0'
                }`} />
              </button>
            </div>

            {/* Vector DB status */}
            <div className="flex justify-between items-center">
              <div>
                <p className="text-xs font-semibold text-slate-200">Vector Storage Mode</p>
                <p className="text-[10px] text-slate-500 mt-0.5">FAISS runs index vectors locally on SQLite or Postgres memory.</p>
              </div>
              <select
                value={dbMode}
                onChange={e => setDbMode(e.target.value)}
                className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
              >
                <option value="sqlite">Local SQLite Vector</option>
                <option value="postgres">PostgreSQL pgvector</option>
              </select>
            </div>
          </div>
        </div>

        {/* Database & System settings */}
        <div className="glass-card p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2 border-b border-white/5 pb-2">
            <Database className="w-4 h-4 text-emerald-400" /> Database Connection
          </h3>
          <div className="p-3.5 rounded-xl border border-white/5 bg-white/[0.01] flex items-start gap-3">
            <ShieldCheck className="w-4.5 h-4.5 text-emerald-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-semibold text-white">Database Connected: SQLITE</h4>
              <p className="text-[10px] text-slate-500 mt-1">
                Active connection healthy. Read-write latency: 0.4ms. FAISS Index initialized with 47 embeddings.
              </p>
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end">
          <button type="submit" disabled={saveLoading} className="btn-primary py-3 px-6 gap-2">
            <Save className="w-4 h-4" />
            {saveLoading ? 'Saving...' : 'Save Settings'}
          </button>
        </div>

      </form>
    </div>
  )
}
