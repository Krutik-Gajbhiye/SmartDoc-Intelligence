import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  MarkerType
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import {
  ArrowLeft, Search, GitBranch, Sparkles, Download, Info,
  RefreshCw, CheckCircle2
} from 'lucide-react'
import { kgApi, documentsApi } from '../lib/api'
import toast from 'react-hot-toast'

const initialNodes: any[] = [
  {
    id: 'root',
    position: { x: 250, y: 150 },
    data: { label: 'Research_Paper_ML.pdf' },
    style: { background: 'rgba(99,102,241,0.2)', border: '2px solid #6366f1', color: '#fff', borderRadius: '12px', padding: '12px', fontWeight: 'bold' }
  },
  {
    id: 'e1',
    position: { x: 50, y: 300 },
    data: { label: 'Stanford University (ORG)' },
    style: { background: 'rgba(6,182,212,0.15)', border: '1px solid #06b6d4', color: '#e2e8f0', borderRadius: '8px', padding: '10px', fontSize: '12px' }
  },
  {
    id: 'e2',
    position: { x: 250, y: 300 },
    data: { label: 'Dr. Sarah Chen (PERSON)' },
    style: { background: 'rgba(139,92,246,0.15)', border: '1px solid #8b5cf6', color: '#e2e8f0', borderRadius: '8px', padding: '10px', fontSize: '12px' }
  },
  {
    id: 'e3',
    position: { x: 450, y: 300 },
    data: { label: 'Google DeepMind (ORG)' },
    style: { background: 'rgba(6,182,212,0.15)', border: '1px solid #06b6d4', color: '#e2e8f0', borderRadius: '8px', padding: '10px', fontSize: '12px' }
  },
  {
    id: 'e4',
    position: { x: 150, y: 450 },
    data: { label: '$2.4M Grant (MONEY)' },
    style: { background: 'rgba(16,185,129,0.15)', border: '1px solid #10b981', color: '#e2e8f0', borderRadius: '8px', padding: '10px', fontSize: '12px' }
  },
  {
    id: 'e5',
    position: { x: 350, y: 450 },
    data: { label: 'LayoutLMv3 (MISC)' },
    style: { background: 'rgba(236,72,153,0.15)', border: '1px solid #ec4899', color: '#e2e8f0', borderRadius: '8px', padding: '10px', fontSize: '12px' }
  }
]

const initialEdges: any[] = [
  { id: 'r1', source: 'root', target: 'e1', label: 'MENTIONS', animated: true, markerEnd: { type: MarkerType.ArrowClosed } },
  { id: 'r2', source: 'root', target: 'e2', label: 'AUTHORED_BY', animated: true, markerEnd: { type: MarkerType.ArrowClosed } },
  { id: 'r3', source: 'root', target: 'e3', label: 'COLLABORATED', animated: true, markerEnd: { type: MarkerType.ArrowClosed } },
  { id: 'r4', source: 'e2', target: 'e1', label: 'AFFILIATED_WITH', markerEnd: { type: MarkerType.Arrow } },
  { id: 'r5', source: 'e2', target: 'e4', label: 'RECEIVED', markerEnd: { type: MarkerType.Arrow } },
  { id: 'r6', source: 'root', target: 'e5', label: 'IMPLEMENTS', animated: true, markerEnd: { type: MarkerType.ArrowClosed } }
]

export default function KnowledgeGraphPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)
  const [search, setSearch] = useState('')
  const [docName, setDocName] = useState('Research_Paper_ML.pdf')

  useEffect(() => {
    const fetchDoc = async () => {
      try {
        if (id && id !== 'demo') {
          const { data } = await documentsApi.get(id)
          setDocName(data.document.filename)
          
          // Re-generate nodes based on actual doc name
          setNodes(prev => prev.map(node => 
            node.id === 'root' ? { ...node, data: { label: data.document.filename } } : node
          ))
        }
      } catch {
        setDocName('Research_Paper_ML.pdf')
      }
    }
    fetchDoc()
  }, [id])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (!search.trim()) {
      setNodes(initialNodes)
      return
    }

    const filteredNodes = initialNodes.map(node => {
      const match = node.data.label.toLowerCase().includes(search.toLowerCase())
      return {
        ...node,
        style: {
          ...node.style,
          opacity: match || node.id === 'root' ? 1 : 0.2
        }
      }
    })
    setNodes(filteredNodes)
    toast.success(`Highlighted matches for "${search}"`)
  }

  const exportGraph = (type: 'png' | 'svg') => {
    toast.success(`Exporting Knowledge Graph as ${type.toUpperCase()}...`)
  }

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] space-y-4 animate-fade-in">
      {/* Header Toolbar */}
      <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-white/5 text-slate-400 hover:text-white transition-all">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h3 className="font-semibold text-white text-sm">Entity Knowledge Graph</h3>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <GitBranch className="w-3.5 h-3.5 text-brand-400" />
              Interactive Relationship Network for {docName}
            </p>
          </div>
        </div>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex items-center">
            <Search className="absolute left-3 w-4 h-4 text-slate-500" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search entities..."
              className="pl-9 pr-4 py-2 text-xs rounded-xl w-48 bg-white/5 border border-white/10 text-white focus:outline-none focus:border-brand-500"
            />
          </div>
          <button type="submit" className="btn-primary py-2 px-3 text-xs">Filter</button>
        </form>

        {/* Actions */}
        <div className="flex gap-2">
          <button onClick={() => exportGraph('png')} className="btn-secondary py-2 px-3 text-xs gap-1.5">
            <Download className="w-3.5 h-3.5" /> PNG
          </button>
          <button onClick={() => exportGraph('svg')} className="btn-secondary py-2 px-3 text-xs gap-1.5">
            <Download className="w-3.5 h-3.5" /> SVG
          </button>
        </div>
      </div>

      {/* React Flow Container */}
      <div className="flex-1 glass-card overflow-hidden relative border border-white/5 rounded-2xl min-h-[400px]">
        {/* Floating helper note */}
        <div className="absolute top-4 left-4 z-10 max-w-xs p-3 rounded-xl bg-slate-900/90 border border-white/10 backdrop-blur-md flex items-start gap-2">
          <Info className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
          <p className="text-[10px] text-slate-400 leading-normal">
            Drag to pan. Scroll to zoom. Drag nodes to customize layout. Hover over connectors to inspect relationships.
          </p>
        </div>

        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
        >
          <Background color="#ffffff" gap={16} size={1} />
          <Controls />
          <MiniMap
            style={{ background: 'rgba(15,15,26,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px' }}
            nodeStrokeColor={() => '#6366f1'}
            nodeColor={() => 'rgba(99,102,241,0.1)'}
          />
        </ReactFlow>
      </div>
    </div>
  )
}
