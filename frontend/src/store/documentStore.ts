import { create } from 'zustand'

interface Document {
  id: string
  filename: string
  file_type: string
  status: 'pending' | 'processing' | 'done' | 'error'
  created_at: string
  page_count?: number
  word_count?: number
  confidence?: number
  summary?: string
  tags?: string[]
}

interface DocumentState {
  documents: Document[]
  currentDoc: Document | null
  setDocuments: (docs: Document[]) => void
  setCurrentDoc: (doc: Document | null) => void
  addDocument: (doc: Document) => void
  updateDocument: (id: string, updates: Partial<Document>) => void
  removeDocument: (id: string) => void
}

export const useDocumentStore = create<DocumentState>((set) => ({
  documents: [],
  currentDoc: null,
  setDocuments: (documents) => set({ documents }),
  setCurrentDoc: (currentDoc) => set({ currentDoc }),
  addDocument: (doc) => set((s) => ({ documents: [doc, ...s.documents] })),
  updateDocument: (id, updates) =>
    set((s) => ({
      documents: s.documents.map((d) => (d.id === id ? { ...d, ...updates } : d)),
    })),
  removeDocument: (id) =>
    set((s) => ({ documents: s.documents.filter((d) => d.id !== id) })),
}))
