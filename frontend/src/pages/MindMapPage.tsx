import { useEffect, useState } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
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
  ArrowLeft, Map, Search, Sparkles, Loader2, Upload
} from 'lucide-react'
import { ocrApi, mindmapApi } from '../lib/api'
import { cacheDocumentText, getCachedDocumentText, getCachedDocumentMeta, cacheDocumentMeta } from '../lib/documentCache'
import { extractTextFromUrl, isUsableExtractedText } from '../lib/documentText'
import toast from 'react-hot-toast'

interface MindMapNode {
  id: string
  label: string
  level: 'root' | 'main' | 'section' | 'detail'
  parent?: string
  collapsed?: boolean
}

/* ── Intelligent text-to-mindmap parser ─────────────────────── */
function parseTextToMindMap(text: string, filename: string): MindMapNode[] {
  const nodes: MindMapNode[] = []
  const docTitle = filename.replace(/\.[^.]+$/, '').replace(/[_-]/g, ' ')
  nodes.push({ id: 'root', label: docTitle, level: 'root' })

  // Split into lines and find structure
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 2)

  // Strategy 1: Detect numbered/titled sections (e.g., "1. Introduction", "## Methodology")
  const sectionPatterns = [
    /^(?:#{1,3})\s+(.+)/,                           // Markdown headers
    /^(\d+)\.\s+(.+)/,                               // Numbered sections: "1. Title"
    /^(?:Chapter|Section|Part)\s+\d+[:.]\s*(.+)/i,   // "Chapter 1: ..."
    /^([A-Z][A-Z\s]{3,}[A-Z])$/,                     // ALL CAPS HEADINGS
    /^(?:Abstract|Introduction|Methodology|Results|Discussion|Conclusion|References|Summary|Background|Objectives|Acknowledgements|Appendix)/i,
  ]

  const sections: { title: string; content: string[] }[] = []
  let currentSection: { title: string; content: string[] } | null = null

  for (const line of lines) {
    let isHeading = false
    let headingTitle = line

    for (const pattern of sectionPatterns) {
      const match = line.match(pattern)
      if (match) {
        isHeading = true
        headingTitle = match[2] || match[1] || line
        break
      }
    }

    if (isHeading && headingTitle.length < 80) {
      if (currentSection) sections.push(currentSection)
      currentSection = { title: headingTitle, content: [] }
    } else if (currentSection) {
      currentSection.content.push(line)
    }
  }
  if (currentSection) sections.push(currentSection)

  // Fallback: if no sections detected, split text into chunks by paragraphs
  if (sections.length === 0) {
    const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 20)
    const chunkSize = Math.max(1, Math.ceil(paragraphs.length / 5))
    const labels = ['Overview', 'Key Content', 'Details', 'Analysis', 'Summary']
    for (let i = 0; i < Math.min(5, paragraphs.length); i++) {
      const chunk = paragraphs.slice(i * chunkSize, (i + 1) * chunkSize)
      sections.push({
        title: labels[i] || `Section ${i + 1}`,
        content: chunk.map(p => p.trim().slice(0, 150))
      })
    }
  }

  // Build mind map nodes from sections (max 6 main topics)
  const maxSections = Math.min(sections.length, 6)
  for (let i = 0; i < maxSections; i++) {
    const s = sections[i]
    const mainId = `t${i + 1}`
    nodes.push({
      id: mainId,
      label: `${i + 1}. ${s.title.slice(0, 40)}`,
      level: 'main',
      parent: 'root'
    })

    // Extract key points from content (max 4 sub-nodes per section)
    const keyPoints = extractKeyPoints(s.content, 4)
    keyPoints.forEach((point, j) => {
      nodes.push({
        id: `${mainId}_d${j + 1}`,
        label: point.slice(0, 50),
        level: 'section',
        parent: mainId
      })
    })
  }

  return nodes
}

function extractKeyPoints(contentLines: string[], max: number): string[] {
  const points: string[] = []
  const seen = new Set<string>()

  for (const line of contentLines) {
    // Skip very short or duplicate-ish lines
    if (line.length < 10) continue
    const normalized = line.toLowerCase().slice(0, 30)
    if (seen.has(normalized)) continue
    seen.add(normalized)

    // Prefer bullet points, numbered items, or sentences with key phrases
    const isBullet = /^[\-•*▸▹]\s/.test(line)
    const isNumbered = /^\d+[.)]\s/.test(line)
    const hasKeyword = /\b(important|key|result|finding|conclusion|method|approach|technique|significant|novel|propose|achieve|demonstrate)\b/i.test(line)

    if (isBullet || isNumbered || hasKeyword || points.length < max) {
      // Clean up the line
      const clean = line.replace(/^[\-•*▸▹\d.)]+\s*/, '').trim()
      if (clean.length > 8 && clean.length < 120) {
        points.push(clean)
      }
    }
    if (points.length >= max) break
  }

  // If still not enough points, take first N meaningful sentences
  if (points.length < 2) {
    for (const line of contentLines) {
      if (line.length > 15 && points.length < max) {
        const sentence = line.split(/[.!?]/)[0].trim()
        if (sentence.length > 10 && sentence.length < 100) {
          points.push(sentence)
        }
      }
    }
  }

  return points.slice(0, max)
}

/* ── Layout generator (same as before, improved spacing) ──── */
const generateLayout = (items: MindMapNode[], collapsedIds: Set<string>) => {
  const nodes: any[] = []
  const edges: any[] = []
  const ySpacings = { root: 50, main: 200, section: 380, detail: 520 }

  const isVisible = (id: string): boolean => {
    let current = items.find(x => x.id === id)
    while (current && current.parent) {
      if (collapsedIds.has(current.parent)) return false
      current = items.find(x => x.id === current!.parent)
    }
    return true
  }

  const rootNode = items.find(x => x.level === 'root')
  if (!rootNode) return { nodes, edges }

  nodes.push({
    id: rootNode.id,
    position: { x: 400, y: ySpacings.root },
    data: { label: rootNode.label, level: 'root' },
    style: {
      background: 'linear-gradient(135deg, rgba(99,102,241,0.35), rgba(139,92,246,0.25))',
      border: '2px solid #6366f1',
      color: '#fff', borderRadius: '16px', padding: '14px 24px',
      fontWeight: 'bold', fontSize: '14px',
      boxShadow: '0 0 30px rgba(99,102,241,0.3)'
    }
  })

  const mainNodes = items.filter(x => x.level === 'main')
  const totalWidth = mainNodes.length * 220
  const startX = 400 - totalWidth / 2 + 110

  mainNodes.forEach((node, idx) => {
    if (!isVisible(node.id)) return
    const xPos = startX + idx * 220
    const colors = ['#06b6d4', '#8b5cf6', '#f59e0b', '#10b981', '#f43f5e', '#3b82f6']
    const color = colors[idx % colors.length]

    nodes.push({
      id: node.id,
      position: { x: xPos, y: ySpacings.main },
      data: { label: node.label, level: 'main' },
      style: {
        background: collapsedIds.has(node.id) ? 'rgba(245,158,11,0.1)' : `${color}18`,
        border: collapsedIds.has(node.id) ? '2px dashed #f59e0b' : `2px solid ${color}`,
        color: '#e2e8f0', borderRadius: '12px', padding: '10px 16px',
        fontSize: '12px', fontWeight: '600', cursor: 'pointer',
        boxShadow: `0 0 15px ${color}25`
      }
    })

    edges.push({
      id: `edge-${node.id}`,
      source: 'root', target: node.id,
      animated: true,
      style: { stroke: '#6366f1', strokeWidth: 2 },
      markerEnd: { type: MarkerType.ArrowClosed }
    })

    const subNodes = items.filter(x => x.parent === node.id)
    subNodes.forEach((sub, subIdx) => {
      if (!isVisible(sub.id)) return
      const subX = xPos + (subIdx - (subNodes.length - 1) / 2) * 130
      nodes.push({
        id: sub.id,
        position: { x: subX, y: ySpacings.section },
        data: { label: sub.label, level: 'section' },
        style: {
          background: `${color}10`, border: `1px solid ${color}60`,
          color: '#cbd5e1', borderRadius: '8px', padding: '8px 12px',
          fontSize: '10px', maxWidth: '140px', lineHeight: '1.3'
        }
      })
      edges.push({
        id: `edge-${sub.id}`,
        source: node.id, target: sub.id,
        style: { stroke: color, strokeWidth: 1.5 },
        markerEnd: { type: MarkerType.Arrow }
      })
    })
  })

  return { nodes, edges }
}

/* ── Main Component ──────────────────────────────────────────── */
export default function MindMapPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as any

  const [mindmapData, setMindmapData] = useState<MindMapNode[]>([])
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set())
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [usedExtractedContent, setUsedExtractedContent] = useState(false)
  const [docName, setDocName] = useState('Document')
  const [nodes, setNodes, onNodesChange] = useNodesState<any>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<any>([])

  // Load document and generate mind map from extracted content
  useEffect(() => {
    const generate = async () => {
      setLoading(true)
      setUsedExtractedContent(false)

      const cachedMeta = id ? getCachedDocumentMeta(id) : null
      let text = ''
      let filename = state?.filename || cachedMeta?.filename || 'Document'
      const fileUrl = state?.url || cachedMeta?.url

      setDocName(filename)
      if (id && (state?.filename || state?.url)) {
        cacheDocumentMeta(id, {
          filename: state?.filename || filename,
          fileType: state?.type,
          url: state?.url,
        })
      }

      // 1. OCR text passed from document viewer / upload flow
      if (state?.ocrText && isUsableExtractedText(state.ocrText)) {
        text = state.ocrText
      }

      // 2. Cached extracted text
      if (!text && id) {
        const cached = getCachedDocumentText(id)
        if (isUsableExtractedText(cached)) text = cached
      }

      // 3. Backend stored OCR text
      if (!text && id && id !== 'undefined') {
        try {
          const { data } = await ocrApi.getText(id)
          if (isUsableExtractedText(data?.text)) text = data.text
        } catch { /* demo mode or backend unavailable */ }
      }

      // 4. Run backend OCR extraction
      if (!text && id && id !== 'undefined') {
        try {
          const { data } = await ocrApi.extract(id)
          if (isUsableExtractedText(data?.text)) {
            text = data.text
            cacheDocumentText(id, text)
          }
        } catch { /* fallback to client extraction */ }
      }

      // 5. Client-side extraction from uploaded file blob URL
      if (!text && fileUrl) {
        const extracted = await extractTextFromUrl(fileUrl, filename)
        if (isUsableExtractedText(extracted)) {
          text = extracted
          if (id) cacheDocumentText(id, text)
        }
      }

      // 6. Generate mind map from extracted text (backend AI first, then local parser)
      if (isUsableExtractedText(text)) {
        if (id) cacheDocumentText(id, text)

        let nodes: MindMapNode[] | null = null
        if (id && id !== 'undefined') {
          try {
            const { data } = await mindmapApi.generate(id)
            nodes = data?.nodes || data?.mindmap || null
          } catch {
            nodes = null
          }
        }

        if (nodes?.length) {
          setMindmapData(nodes)
          setUsedExtractedContent(true)
        } else {
          setMindmapData(parseTextToMindMap(text, filename))
          setUsedExtractedContent(true)
        }
      } else {
        const ext = filename.split('.').pop()?.toLowerCase() || ''
        const name = filename.replace(/\.[^.]+$/, '').replace(/[_-]/g, ' ')
        setMindmapData(generateFallbackMindmap(name, ext))
        toast.error('Could not read document text — showing template. Open the document and run OCR first.')
      }

      setLoading(false)
    }

    generate()
  }, [id, state])

  // Re-layout when data or collapse state changes
  useEffect(() => {
    if (mindmapData.length > 0) {
      const layout = generateLayout(mindmapData, collapsedIds)
      setNodes(layout.nodes)
      setEdges(layout.edges)
    }
  }, [mindmapData, collapsedIds])

  const handleNodeClick = (_: any, node: any) => {
    const item = mindmapData.find(x => x.id === node.id)
    if (item && item.level === 'main') {
      const next = new Set(collapsedIds)
      if (next.has(node.id)) {
        next.delete(node.id)
        toast.success(`Expanded: ${item.label}`)
      } else {
        next.add(node.id)
        toast.success(`Collapsed: ${item.label}`)
      }
      setCollapsedIds(next)
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (!search.trim()) {
      const layout = generateLayout(mindmapData, collapsedIds)
      setNodes(layout.nodes)
      return
    }
    setNodes(prev => prev.map(node => {
      const match = node.data.label.toLowerCase().includes(search.toLowerCase())
      return {
        ...node,
        style: {
          ...node.style,
          boxShadow: match ? '0 0 20px rgba(99,102,241,0.9)' : 'none',
          opacity: match || node.id === 'root' ? 1 : 0.3
        }
      }
    }))
  }

  const exportMindmap = (format: 'pdf' | 'svg' | 'png') => {
    toast.success(`Exporting Mind Map as ${format.toUpperCase()}...`)
  }

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] space-y-4 animate-fade-in">
      {/* Top bar */}
      <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-white/5 text-slate-400 hover:text-white transition-all">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h3 className="font-semibold text-white text-sm font-sans flex items-center gap-1.5">
              <Map className="w-4 h-4 text-brand-400" />
              AI Mind Map — {docName}
            </h3>
            <p className="text-xs text-slate-500">
              {usedExtractedContent ? 'Built from extracted document content' : 'Template structure (extract text for full map)'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex items-center">
            <Search className="absolute left-3 w-3.5 h-3.5 text-slate-500" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search mindmap..."
              className="pl-9 pr-4 py-2 text-xs rounded-xl w-44 bg-white/5 border border-white/10 text-white focus:outline-none focus:border-brand-500"
            />
          </div>
          <button type="submit" className="btn-primary py-2 px-3 text-xs">Search</button>
        </form>

        <div className="flex gap-1.5">
          <button onClick={() => exportMindmap('png')} className="btn-secondary py-2 px-3 text-xs">PNG</button>
          <button onClick={() => exportMindmap('svg')} className="btn-secondary py-2 px-3 text-xs">SVG</button>
          <button onClick={() => exportMindmap('pdf')} className="btn-secondary py-2 px-3 text-xs">PDF</button>
        </div>
      </div>

      {/* React Flow Mind Map */}
      <div className="flex-1 glass-card overflow-hidden relative border border-white/5 rounded-2xl min-h-[400px]">
        {loading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-brand-400 animate-spin" />
            <p className="text-sm text-slate-400">Analyzing document and building mind map...</p>
          </div>
        ) : (
          <>
            <div className="absolute top-4 left-4 z-10 max-w-xs p-3 rounded-xl bg-slate-900/90 border border-white/10 backdrop-blur-md flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-brand-400 flex-shrink-0 mt-0.5" />
              <p className="text-[10px] text-slate-400 leading-normal">
                Mind map generated from <strong className="text-cyan-400">{docName}</strong>
                {usedExtractedContent ? ' using extracted text.' : ' (template — upload & open document for real content).'}
                {' '}Click <strong className="text-cyan-400">colored nodes</strong> to collapse/expand. Drag to rearrange.
              </p>
            </div>

            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onNodeClick={handleNodeClick}
              fitView
            >
              <Background color="#ffffff08" gap={24} size={1} />
              <Controls />
              <MiniMap
                style={{ background: 'rgba(15,15,26,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px' }}
                nodeStrokeColor={() => '#6366f1'}
                nodeColor={() => 'rgba(99,102,241,0.15)'}
              />
            </ReactFlow>
          </>
        )}
      </div>
    </div>
  )
}

/* ── Smart fallback based on filename ────────────────────────── */
function generateFallbackMindmap(name: string, ext: string): MindMapNode[] {
  const nodes: MindMapNode[] = [
    { id: 'root', label: name || 'Uploaded Document', level: 'root' }
  ]

  if (ext === 'pptx' || ext === 'ppt') {
    const topics = ['Title & Introduction', 'Key Topics', 'Visual Content', 'Data & Charts', 'Conclusion']
    const details: string[][] = [
      ['Presentation title', 'Author info', 'Date & context'],
      ['Main arguments', 'Supporting evidence', 'Case studies'],
      ['Diagrams & images', 'Infographics', 'Screenshots'],
      ['Statistics', 'Trend analysis', 'Comparisons'],
      ['Summary', 'Action items', 'Next steps'],
    ]
    topics.forEach((t, i) => {
      const mainId = `t${i + 1}`
      nodes.push({ id: mainId, label: `${i + 1}. ${t}`, level: 'main', parent: 'root' })
      details[i].forEach((d, j) => {
        nodes.push({ id: `${mainId}_d${j + 1}`, label: d, level: 'section', parent: mainId })
      })
    })
  } else if (ext === 'pdf') {
    const topics = ['Document Header', 'Content Sections', 'Tables & Data', 'References', 'Appendix']
    const details: string[][] = [
      ['Title & metadata', 'Author details', 'Abstract/summary'],
      ['Key arguments', 'Methodology', 'Analysis'],
      ['Data tables', 'Figures', 'Statistics'],
      ['Citations', 'Bibliography', 'Sources'],
      ['Supplementary data', 'Notes', 'Glossary'],
    ]
    topics.forEach((t, i) => {
      const mainId = `t${i + 1}`
      nodes.push({ id: mainId, label: `${i + 1}. ${t}`, level: 'main', parent: 'root' })
      details[i].forEach((d, j) => {
        nodes.push({ id: `${mainId}_d${j + 1}`, label: d, level: 'section', parent: mainId })
      })
    })
  } else {
    // Generic image/docx fallback
    const topics = ['Content Overview', 'Key Elements', 'Visual Analysis', 'Extracted Text']
    const details: string[][] = [
      ['Document type', 'File metadata'],
      ['Primary content', 'Highlighted areas'],
      ['Layout structure', 'Image regions'],
      ['OCR output', 'Key phrases'],
    ]
    topics.forEach((t, i) => {
      const mainId = `t${i + 1}`
      nodes.push({ id: mainId, label: `${i + 1}. ${t}`, level: 'main', parent: 'root' })
      details[i].forEach((d, j) => {
        nodes.push({ id: `${mainId}_d${j + 1}`, label: d, level: 'section', parent: mainId })
      })
    })
  }

  return nodes
}
