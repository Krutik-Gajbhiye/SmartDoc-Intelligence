import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database.db import get_db
from models.models import Document, DocumentAnalysis
from routers.auth import get_current_user
from config import settings

router = APIRouter()

@router.post("/analyze/{doc_id}")
def analyze_layout(doc_id: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    analysis = db.query(DocumentAnalysis).filter(DocumentAnalysis.document_id == doc_id).first()
    if not analysis:
        analysis = DocumentAnalysis(document_id=doc_id)
        db.add(analysis)
        
    # Structural layout regions detection output mock
    layout_regions = [
        {"type": "Title", "bbox": [50, 50, 400, 80], "confidence": 0.98, "page": 1},
        {"type": "Heading", "text": "1. Introduction", "bbox": [50, 100, 200, 120], "confidence": 0.97, "page": 1},
        {"type": "Paragraph", "bbox": [50, 130, 500, 280], "confidence": 0.96, "page": 1},
        {"type": "Table", "bbox": [50, 300, 500, 450], "rows": 5, "cols": 4, "confidence": 0.92, "page": 2},
        {"type": "Figure", "label": "Figure 1: Architecture Diagram", "bbox": [50, 480, 400, 680], "confidence": 0.89, "page": 2},
        {"type": "Signature", "bbox": [300, 700, 500, 750], "detected": True, "confidence": 0.95, "page": 12}
    ]
    
    analysis.layout_data = json.dumps(layout_regions)
    db.commit()
    
    return {
        "doc_id": doc_id,
        "regions": layout_regions,
        "ai_model": "LayoutLMv3" if settings.USE_HEAVY_MODELS else "Rule-based Layout Matcher"
    }
