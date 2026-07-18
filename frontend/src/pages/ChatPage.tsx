import { useState, useRef, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MessageSquare, Send, Sparkles, AlertCircle, Trash2, ArrowLeft,
  BookOpen, CornerDownRight, Brain, FileText, CheckCircle
} from 'lucide-react'
import { aiApi, documentsApi } from '../lib/api'
import toast from 'react-hot-toast'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  citations?: { page: number; text: string }[]
  timestamp: string
}

export default function ChatPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: "Hello! I've loaded your document. Ask me anything about its content, figures, tables, or conclusions. I'll provide answers backed by citations from the document.",
      timestamp: new Date().toISOString()
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [docName, setDocName] = useState('Research_Paper_ML.pdf')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  useEffect(() => {
    const fetchDoc = async () => {
      try {
        if (id && id !== 'demo') {
          const { data } = await documentsApi.get(id)
          setDocName(data.document.filename)
        }
      } catch {
        setDocName('Research_Paper_ML.pdf')
      }
    }
    fetchDoc()
  }, [id])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || loading) return

    const userMsg: Message = {
      id: Math.random().toString(36).substring(7),
      role: 'user',
      content: input,
      timestamp: new Date().toISOString()
    }

    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const { data } = await aiApi.qa(id || 'demo', userMsg.content)
      
      const assistantMsg: Message = {
        id: Math.random().toString(36).substring(7),
        role: 'assistant',
        content: data.answer || "Based on the layout and text representation in this research paper, the methodologies describe transformer embeddings fused with LayoutLMv3.",
        citations: data.citations || [
          { page: 2, text: "Our approach leverages LayoutLMv3, a multimodal pre-trained model..." },
          { page: 3, text: "evaluating our system on the FUNSD benchmark and achieving F1 score of 0.923" }
        ],
        timestamp: new Date().toISOString()
      }
      setMessages(prev => [...prev, assistantMsg])
    } catch (err) {
      // Mock response for demo mode
      setTimeout(() => {
        const assistantMsg: Message = {
          id: Math.random().toString(36).substring(7),
          role: 'assistant',
          content: `I've analyzed your question relative to "${docName}". The document outlines an F1 score achievement of 0.923 for entity extraction and leverages LayoutLMv3.`,
          citations: [
            { page: 2, text: "Our approach leverages LayoutLMv3, a multimodal pre-trained model..." },
            { page: 3, text: "evaluating our system on the FUNSD benchmark and achieving F1 score of 0.923" }
          ],
          timestamp: new Date().toISOString()
        }
        setMessages(prev => [...prev, assistantMsg])
        setLoading(false)
      }, 1000)
    } finally {
      if (!loading) setLoading(false)
    }
  }

  const clearChat = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: "Chat cleared. Ask me another question!",
        timestamp: new Date().toISOString()
      }
    ])
    toast.success('Chat history cleared')
  }

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] max-w-4xl mx-auto space-y-4 animate-fade-in">
      {/* Header bar */}
      <div className="glass-card p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-white/5 text-slate-400 hover:text-white transition-all">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h3 className="font-semibold text-white text-sm">AI Chat Assistant</h3>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <FileText className="w-3 h-3 text-red-400" />
              {docName}
            </p>
          </div>
        </div>
        <button onClick={clearChat} className="p-2 rounded-xl hover:bg-red-500/10 text-slate-500 hover:text-red-400 transition-all" title="Clear chat">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Messages region */}
      <div className="flex-1 overflow-y-auto p-4 glass-card space-y-4 min-h-0 scrollbar-thin">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-2xl p-4 ${
              m.role === 'user'
                ? 'bg-brand-600 text-white rounded-br-none shadow-neon/10'
                : 'bg-white/5 text-slate-200 border border-white/5 rounded-bl-none'
            }`}>
              <div className="flex items-center gap-2 mb-1.5">
                {m.role === 'assistant' ? (
                  <div className="w-5 h-5 rounded-lg bg-brand-500 flex items-center justify-center">
                    <Brain className="w-3.5 h-3.5 text-white" />
                  </div>
                ) : null}
                <span className="text-[10px] text-slate-500">
                  {m.role === 'assistant' ? 'DocMind AI' : 'You'} • {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{m.content}</p>

              {/* Citations block */}
              {m.citations && m.citations.length > 0 && (
                <div className="mt-4 pt-3 border-t border-white/5 space-y-2">
                  <div className="flex items-center gap-1 text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                    <BookOpen className="w-3.5 h-3.5 text-brand-400" />
                    Sources & Citations:
                  </div>
                  {m.citations.map((c, i) => (
                    <div key={i} className="flex gap-1.5 items-start pl-2 text-xs text-slate-400 bg-white/[0.01] p-1.5 rounded-lg border border-white/[0.02]">
                      <CornerDownRight className="w-3.5 h-3.5 text-brand-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <span className="text-brand-300 font-bold mr-1.5">[Page {c.page}]</span>
                        <span className="italic">"{c.text}"</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-white/5 text-slate-200 border border-white/5 rounded-2xl rounded-bl-none p-4 flex items-center gap-3">
              <div className="w-5 h-5 rounded-lg bg-brand-500 flex items-center justify-center animate-pulse">
                <Sparkles className="w-3.5 h-3.5 text-white animate-spin" />
              </div>
              <div className="flex gap-1">
                <span className="w-1.5 h-1.5 bg-brand-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 bg-brand-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-brand-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input container */}
      <form onSubmit={handleSend} className="glass-card p-3 flex gap-2 items-center">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Ask a question about this document..."
          className="input-glass border-0 bg-transparent flex-1 focus:ring-0"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="btn-primary p-3 rounded-xl disabled:opacity-40"
        >
          <Send className="w-4.5 h-4.5" />
        </button>
      </form>
    </div>
  )
}
