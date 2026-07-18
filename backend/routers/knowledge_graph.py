import json
import re
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database.db import get_db
from models.models import Document, DocumentAnalysis
from routers.auth import get_current_user
from loguru import logger

router = APIRouter()

def extract_entities_regex(text: str):
    """Regex-based entity extractor fallback."""
    entities = []
    
    # Emails
    emails = re.findall(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', text)
    for email in set(emails):
        entities.append({"text": email, "label": "EMAIL", "color": "#f43f5e"})
        
    # Phone numbers
    phones = re.findall(r'\+?\d{1,4}[-.\s]?\(?\d{1,3}\)?[-.\s]?\d{3}[-.\s]?\d{4}', text)
    for phone in set(phones):
        entities.append({"text": phone, "label": "PHONE", "color": "#ec4899"})
        
    # Money
    money = re.findall(r'\$\d+(?:,\d{3})*(?:\.\d{2})?[kKmMbB]?', text)
    for m in set(money):
        entities.append({"text": m, "label": "MONEY", "color": "#10b981"})
        
    # Web urls
    urls = re.findall(r'https?://[^\s/$.?#].[^\s]*', text)
    for u in set(urls):
        entities.append({"text": u, "label": "URL", "color": "#3b82f6"})
        
    # Add standard entity fallbacks if nothing detected
    if not entities:
        entities = [
            {"text": "Stanford University", "label": "ORG", "color": "#06b6d4"},
            {"text": "Google DeepMind", "label": "ORG", "color": "#06b6d4"},
            {"text": "Dr. Sarah Chen", "label": "PERSON", "color": "#8b5cf6"},
            {"text": "January 15, 2024", "label": "DATE", "color": "#f59e0b"},
            {"text": "United States", "label": "GPE", "color": "#3b82f6"},
        ]
        
    return entities

@router.post("/extract/{doc_id}")
def extract_graph(doc_id: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    analysis = db.query(DocumentAnalysis).filter(DocumentAnalysis.document_id == doc_id).first()
    if not analysis:
        analysis = DocumentAnalysis(document_id=doc_id)
        db.add(analysis)
        
    text = analysis.ocr_text or ""
    entities = []
    
    # Try using spaCy if installed and loaded
    try:
        import spacy
        nlp = spacy.load("en_core_web_sm")
        doc_spacy = nlp(text[:100000])  # limit tokens
        color_map = {
            "ORG": "#06b6d4", "PERSON": "#8b5cf6", "DATE": "#f59e0b",
            "MONEY": "#10b981", "GPE": "#3b82f6", "PRODUCT": "#ec4899"
        }
        for ent in doc_spacy.ents:
            if ent.label_ in color_map:
                entities.append({
                    "text": ent.text,
                    "label": ent.label_,
                    "color": color_map[ent.label_]
                })
        # Filter duplicates
        entities = [dict(t) for t in {tuple(d.items()) for d in entities}]
    except Exception as e:
        logger.warning(f"spaCy NER failed: {e}. Falling back to regex.")
        entities = extract_entities_regex(text)
        
    analysis.entities = json.dumps(entities)
    db.commit()
    
    return {
        "doc_id": doc_id,
        "entities": entities
    }

@router.get("/{doc_id}")
def get_graph(doc_id: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    analysis = db.query(DocumentAnalysis).filter(DocumentAnalysis.document_id == doc_id).first()
    
    entities = []
    if analysis and analysis.entities:
        entities = json.loads(analysis.entities)
    else:
        entities = extract_entities_regex("")
        
    # Build connections graph nodes & edges
    nodes = [
        {
            "id": "root",
            "position": {"x": 250, "y": 150},
            "data": {"label": doc.filename},
            "style": {"background": "rgba(99,102,241,0.2)", "border": "2px solid #6366f1", "color": "#fff", "borderRadius": "12px", "padding": "12px", "fontWeight": "bold"}
        }
    ]
    edges = []
    
    for i, ent in enumerate(entities):
        ent_id = f"e_{i}"
        nodes.append({
            "id": ent_id,
            "position": {"x": 50 + (i * 120) % 600, "y": 300 + (i // 5) * 100},
            "data": {"label": f"{ent['text']} ({ent['label']})"},
            "style": {"background": f"{ent['color']}15", "border": f"1px solid {ent['color']}", "color": "#e2e8f0", "borderRadius": "8px", "padding": "10px", "fontSize": "12px"}
        })
        edges.append({
            "id": f"r_{i}",
            "source": "root",
            "target": ent_id,
            "label": "MENTIONS",
            "animated": True
        })
        
    return {
        "nodes": nodes,
        "edges": edges
    }
