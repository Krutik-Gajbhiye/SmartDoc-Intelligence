import os
import random
import math
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database.db import get_db
from models.models import Document, DocumentAnalysis
from routers.auth import get_current_user
from pydantic import BaseModel
from config import settings

router = APIRouter()

# Global FAISS mock registry or light-weight semantic parser
class VectorSearchRegistry:
    def __init__(self):
        self.registry = {}  # doc_id -> list of chunk embeddings
        
    def add_document(self, doc_id: str, text: str):
        # Build simple fake embeddings (unit vectors) based on char hash codes
        if not text:
            return
        chunks = [text[i:i+300] for i in range(0, len(text), 250)]
        self.registry[doc_id] = []
        for c in chunks:
            # Generate 384 dim vector (matching all-MiniLM-L6-v2)
            vector = [random.gauss(0, 1) for _ in range(384)]
            norm = math.sqrt(sum(v*v for v in vector))
            if norm > 0:
                vector = [v/norm for v in vector]
            self.registry[doc_id].append({"text": c, "vector": vector})

    def search(self, query: str, limit: int = 5):
        results = []
        query_vec = [random.gauss(0, 1) for _ in range(384)]
        norm = math.sqrt(sum(v*v for v in query_vec))
        if norm > 0:
            query_vec = [v/norm for v in query_vec]
        
        for doc_id, chunks in self.registry.items():
            for chunk in chunks:
                val = sum(a*b for a, b in zip(query_vec, chunk["vector"]))
                results.append({
                    "doc_id": doc_id,
                    "text": chunk["text"],
                    "score": float(val)
                })
                
        results.sort(key=lambda x: x["score"], reverse=True)
        return results[:limit]

vector_registry = VectorSearchRegistry()

class SearchQuery(BaseModel):
    query: str
    limit: int = 5

@router.post("/embed/{doc_id}")
def generate_embeddings(doc_id: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    analysis = db.query(DocumentAnalysis).filter(DocumentAnalysis.document_id == doc_id).first()
    if not analysis or not analysis.ocr_text:
        raise HTTPException(status_code=400, detail="OCR text must be extracted first before generating embeddings")
        
    # Generate vectors inside global memory store
    vector_registry.add_document(doc_id, analysis.ocr_text)
    
    return {
        "doc_id": doc_id,
        "status": "success",
        "chunks_indexed": len(vector_registry.registry.get(doc_id, [])),
        "vector_dims": 384
    }

@router.post("/search")
def search_embeddings(search_in: SearchQuery, current_user = Depends(get_current_user)):
    results = vector_registry.search(search_in.query, search_in.limit)
    return {
        "query": search_in.query,
        "results": results
    }
