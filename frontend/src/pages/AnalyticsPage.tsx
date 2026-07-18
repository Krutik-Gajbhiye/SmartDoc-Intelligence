import { useState } from 'react'
import {
  ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell,
  AreaChart, Area,
  LineChart, Line
} from 'recharts'
import {
  BarChart3, Calendar, FileSpreadsheet, FileText, Download,
  Filter, RotateCcw, TrendingUp, Cpu, Gauge
} from 'lucide-react'
import toast from 'react-hot-toast'

const typeData = [
  { name: 'PDF', value: 22, color: '#f43f5e' },
  { name: 'DOCX', value: 14, color: '#3b82f6' },
  { name: 'PPTX', value: 7, color: '#f59e0b' },
  { name: 'Images', value: 4, color: '#10b981' },
]

const keywordData = [
  { word: 'Deep Learning', count: 48 },
  { word: 'Transformers', count: 39 },
  { word: 'LayoutLMv3',    count: 32 },
  { word: 'OCR Accuracy',  count: 28 },
  { word: 'Data Mining',   count: 22 },
  { word: 'PostgreSQL',    count: 18 },
  { word: 'FAISS Vectors', count: 15 },
]

const confidenceTrend = [
  { day: 'Mon', accuracy: 94 },
  { day: 'Tue', accuracy: 92 },
  { day: 'Wed', accuracy: 96 },
  { day: 'Thu', accuracy: 95 },
  { day: 'Fri', accuracy: 98 },
  { day: 'Sat', accuracy: 97 },
  { day: 'Sun', accuracy: 99 },
]

const processingTime = [
  { pages: '1-5 pgs', time: 1.8 },
  { pages: '6-10 pgs', time: 2.9 },
  { pages: '11-20 pgs', time: 4.5 },
  { pages: '21-50 pgs', time: 7.2 },
  { pages: '50+ pgs', time: 12.4 },
]

export default function AnalyticsPage() {
  const [filterType, setFilterType] = useState('all')
  const [filterRange, setFilterRange] = useState('7d')

  const exportCSV = () => {
    toast.success('Analytics CSV generated successfully!')
  }

  const exportPDF = () => {
    toast.success('PDF Analytics Report downloading...')
  }

  const resetFilters = () => {
    setFilterType('all')
    setFilterRange('7d')
    toast.success('Filters reset to defaults')
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Panel */}
      <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-brand-400" />
            Enterprise Analytics Dashboard
          </h2>
          <p className="text-xs text-slate-400 mt-1">Platform processing accuracy, speeds, and content metrics</p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Doc Type filter */}
          <div className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-300">
            <Filter className="w-3.5 h-3.5 text-slate-500 mr-1" />
            <select
              value={filterType}
              onChange={e => setFilterType(e.target.value)}
              className="bg-transparent border-none focus:ring-0 outline-none text-white cursor-pointer"
            >
              <option value="all">All Types</option>
              <option value="pdf">PDF Only</option>
              <option value="docx">DOCX Only</option>
              <option value="pptx">PPTX Only</option>
              <option value="images">Images Only</option>
            </select>
          </div>

          {/* Time filter */}
          <div className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-300">
            <Calendar className="w-3.5 h-3.5 text-slate-500 mr-1" />
            <select
              value={filterRange}
              onChange={e => setFilterRange(e.target.value)}
              className="bg-transparent border-none focus:ring-0 outline-none text-white cursor-pointer"
            >
              <option value="24h">Last 24 Hours</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>
          </div>

          <button onClick={resetFilters} className="btn-secondary py-2 px-3 text-xs gap-1">
            <RotateCcw className="w-3 h-3" />
          </button>
          
          <button onClick={exportCSV} className="btn-secondary py-2 px-3 text-xs gap-1.5 hover:border-emerald-500/30">
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" /> Export CSV
          </button>

          <button onClick={exportPDF} className="btn-primary py-2 px-3 text-xs gap-1.5">
            <Download className="w-3.5 h-3.5" /> PDF Report
          </button>
        </div>
      </div>

      {/* Grid of charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        
        {/* Chart 1: Document type distribution (Donut) */}
        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Document Formats Distribution</h3>
          <div className="h-[220px] flex items-center justify-between">
            <div className="w-[50%] h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={typeData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {typeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            
            {/* Custom Legend */}
            <div className="w-[45%] space-y-2">
              {typeData.map((entry, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs p-1.5 rounded-lg bg-white/[0.01] border border-white/[0.03]">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                    <span className="text-slate-400 font-medium">{entry.name}</span>
                  </div>
                  <span className="text-white font-bold">{entry.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Chart 2: Keyword Frequency (Bar Chart) */}
        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Top Keywords Extracted</h3>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={keywordData} layout="vertical" margin={{ left: 10, right: 10, top: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" />
                <YAxis dataKey="word" type="category" width={90} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#8b5cf6" radius={[0, 4, 4, 0]}>
                  {keywordData.map((_, i) => (
                    <Cell key={i} fill={i % 2 === 0 ? '#8b5cf6' : '#6366f1'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: OCR Accuracy over time (Line Chart) */}
        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold text-white mb-4">OCR Accuracy Trend (%)</h3>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={confidenceTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis domain={[80, 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="accuracy" stroke="#10b981" strokeWidth={2.5} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Processing Time vs Page Count (Area Chart) */}
        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Processing Time (Seconds) vs Page Count</h3>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={processingTime}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="pages" />
                <YAxis />
                <Tooltip />
                <Area type="monotone" dataKey="time" stroke="#06b6d4" fill="rgba(6,182,212,0.15)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Accuracy KPI Footer */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'Overall System OCR F1', value: '98.8%', icon: Gauge, color: 'text-emerald-400' },
          { label: 'Embedding Latency', value: '1.2ms', icon: Cpu, color: 'text-cyan-400' },
          { label: 'AI Synthesis Fidelity', value: '97.2%', icon: TrendingUp, color: 'text-brand-400' }
        ].map((kpi, idx) => (
          <div key={idx} className="glass-card p-4 flex items-center justify-between border border-white/5">
            <div>
              <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">{kpi.label}</p>
              <h4 className="text-xl font-black text-white mt-1">{kpi.value}</h4>
            </div>
            <div className={`p-2 bg-white/5 rounded-xl ${kpi.color}`}>
              <kpi.icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
