import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Search, Bell, Plus } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuthStore } from '../store/authStore'

const routeTitles: Record<string, string> = {
  '/dashboard':   'Dashboard',
  '/upload':      'Upload Document',
  '/analytics':   'Analytics',
  '/compare':     'Compare Documents',
  '/settings':    'Settings',
}

export default function Topbar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const [search, setSearch] = useState('')
  const [showNotif, setShowNotif] = useState(false)

  const title = routeTitles[pathname]
    || (pathname.startsWith('/document') ? 'Document Viewer'
    : pathname.startsWith('/chat')     ? 'AI Chat'
    : pathname.startsWith('/graph')    ? 'Knowledge Graph'
    : pathname.startsWith('/mindmap')  ? 'Mind Map'
    : 'DocMind AI')

  return (
    <header className="flex items-center gap-4 px-6 py-3 flex-shrink-0"
      style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'rgba(10,10,20,0.6)', backdropFilter: 'blur(12px)' }}>

      {/* Page title */}
      <h1 className="text-base font-semibold text-white mr-auto">{title}</h1>

      {/* Search */}
      <div className="relative hidden md:flex items-center">
        <Search className="absolute left-3 w-4 h-4 text-slate-500" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search documents..."
          className="pl-9 pr-4 py-2 text-sm rounded-xl w-56 transition-all"
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.07)',
            color: '#e2e8f0',
          }}
          onFocus={e => (e.target.style.borderColor = 'rgba(99,102,241,0.4)')}
          onBlur={e => (e.target.style.borderColor = 'rgba(255,255,255,0.07)')}
        />
      </div>

      {/* Upload quick action */}
      <button
        onClick={() => navigate('/upload')}
        className="btn-primary py-2 px-4 text-sm hidden sm:flex"
      >
        <Plus className="w-4 h-4" />
        New Upload
      </button>

      {/* Notifications */}
      <div className="relative">
        <button
          onClick={() => setShowNotif(!showNotif)}
          className="relative p-2 rounded-xl transition-all hover:bg-white/5"
          style={{ border: '1px solid rgba(255,255,255,0.06)' }}
        >
          <Bell className="w-4 h-4 text-slate-400" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-brand-500" />
        </button>
        <AnimatePresence>
          {showNotif && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.95 }}
              className="absolute right-0 top-12 w-72 glass-card p-4 z-50"
            >
              <p className="text-sm font-semibold text-white mb-3">Notifications</p>
              {[
                { msg: 'Document analysis complete', time: '2m ago', color: 'bg-emerald-400' },
                { msg: 'Knowledge graph generated', time: '5m ago', color: 'bg-brand-400' },
                { msg: 'Export ready to download',  time: '12m ago', color: 'bg-cyan-400' },
              ].map((n, i) => (
                <div key={i} className="flex items-start gap-3 py-2 border-b border-white/5 last:border-0">
                  <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${n.color}`} />
                  <div>
                    <p className="text-xs text-slate-300">{n.msg}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">{n.time}</p>
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  )
}
