import json
import re
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database.db import get_db
from models.models import Document, DocumentAnalysis
from routers.auth import get_current_user
from config import settings
from services.text_extraction import extract_text_from_document, is_placeholder_text
from loguru import logger

router = APIRouter()

def query_gemini_mindmap(text: str, doc_title: str) -> list:
    """Uses Gemini API to build a high-quality hierarchical mind map JSON."""
    if not settings.GEMINI_API_KEY:
        return []
    try:
        import google.generativeai as genai
        genai.configure(api_key=settings.GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")
        
        prompt = f"""
        You are an AI research assistant. Analyze the following document text and extract a hierarchical mind map structure that summarizes the key themes, methodologies, and findings.
        
        Return ONLY a JSON array of nodes with the following format:
        [
          {{"id": "root", "label": "{doc_title}", "level": "root"}},
          {{"id": "t1", "label": "Main Category 1", "level": "main", "parent": "root"}},
          {{"id": "t1_d1", "label": "Subpoint/Detail 1.1", "level": "section", "parent": "t1"}},
          {{"id": "t2", "label": "Main Category 2", "level": "main", "parent": "root"}},
          {{"id": "t2_d1", "label": "Subpoint/Detail 2.1", "level": "section", "parent": "t2"}}
        ]
        
        Rules:
        - Max 5 main category nodes ("level": "main", ids like "t1", "t2", etc.).
        - Max 4 detail nodes ("level": "section", ids like "t1_d1", "t1_d2") per main category.
        - Labels must be short (max 40 chars).
        - Respond ONLY with the raw JSON array. No markdown, no explanation.
        
        Document Text:
        {text[:4000]}
        """
        
        response = model.generate_content(prompt)
        content = response.text.strip()
        
        # Clean markdown code block wraps
        if content.startswith("```json"):
            content = content[7:]
        if content.endswith("```"):
            content = content[:-3]
        content = content.strip()
        
        data = json.loads(content)
        if isinstance(data, list) and len(data) > 0:
            return data
    except Exception as e:
        logger.error(f"Gemini mindmap generation failed: {e}")
    return []

def parse_mindmap_heuristics(text: str, filename: str) -> list:
    """Smart heuristic parsing in Python to construct a custom hierarchical mind map from raw text."""
    nodes = []
    doc_title = filename
    if '.' in filename:
        parts = filename.split('.')[:-1]
        doc_title = " ".join(parts).replace('_', ' ').replace('-', ' ')
    
    nodes.append({"id": "root", "label": doc_title, "level": "root"})
    
    if not text or len(text.strip()) < 30:
        # Default smart template based on extension
        ext = filename.split('.')[-1].lower() if '.' in filename else ''
        if ext in ['pptx', 'ppt']:
            topics = ["Slide Overview", "Presenting Content", "Core Methodology", "Key Visuals", "Conclusion"]
        elif ext == 'pdf':
            topics = ["Introduction", "Literature Review", "Proposed Methodology", "Results", "Future Research"]
        else:
            topics = ["Overview", "Key Concepts", "Detailed Analysis", "Key Findings"]
            
        for i, topic in enumerate(topics):
            main_id = f"t{i+1}"
            nodes.append({"id": main_id, "label": f"{i+1}. {topic}", "level": "main", "parent": "root"})
            nodes.append({"id": f"{main_id}_d1", "label": "Primary details & points", "level": "section", "parent": main_id})
            nodes.append({"id": f"{main_id}_d2", "label": "Key analytical summaries", "level": "section", "parent": main_id})
        return nodes

    # Parse text into lines
    lines = [l.strip() for l in text.split('\n') if len(l.strip()) > 3]
    
    # Simple regex heading detection
    heading_patterns = [
        r'^#+\s+(.+)$',
        r'^(\d+)\.\s+(.+)$',
        r'^(Chapter|Section|Part)\s+\d+[:.]?\s*(.+)$',
        r'^([A-Z\s]{4,30})$'
    ]
    
    sections = []
    current_sec = None
    
         
    for line in lines:
        is_heading = False
        for p in heading_patterns:
            m = re.match(p, line)
            if m:
                is_heading = True
                title = m.group(1) or m.group(2) or line
                if current_sec:
                    sections.append(current_sec)
                current_sec = {"title": title.strip(), "points": []}
                break
        
        if not is_heading and current_sec:
            # Add bullet points or sentences
            if len(line) < 150:
                clean_point = re.sub(r'^[-•*▸▹\d.)]+\s*', '', line).strip()
                if len(clean_point) > 10 and clean_point not in current_sec["points"]:
                    current_sec["points"].append(clean_point)
                    
    if current_sec:
        sections.append(current_sec)
        
    # Fallback to chunks if no sections found
    if not sections:
        chunks = [lines[i:i+4] for i in range(0, len(lines), 4)]
        for i, chunk in enumerate(chunks[:5]):
            sections.append({
                "title": f"Summary Part {i+1}",
                "points": [re.sub(r'^[-•*▸▹\d.)]+\s*', '', l)[:50] for l in chunk if len(l) > 10]
            })
            
    # Compile JSON mind map nodes
    for i, sec in enumerate(sections[:5]):
        main_id = f"t{i+1}"
        nodes.append({
            "id": main_id, 
            "label": f"{i+1}. {sec['title'][:35]}", 
            "level": "main", 
            "parent": "root"
        })
        for j, pt in enumerate(sec["points"][:3]):
            nodes.append({
                "id": f"{main_id}_d{j+1}", 
                "label": pt[:45], 
                "level": "section", 
                "parent": main_id
            })
            
    return nodes

@router.post("/generate/{doc_id}")
def generate_mindmap(doc_id: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    analysis = db.query(DocumentAnalysis).filter(DocumentAnalysis.document_id == doc_id).first()
    if not analysis:
        analysis = DocumentAnalysis(document_id=doc_id)
        db.add(analysis)
        
    text = analysis.ocr_text or ""
    if is_placeholder_text(text):
        extracted_text, confidence = extract_text_from_document(
            doc.file_path, doc.file_type, doc.filename
        )
        if extracted_text.strip():
            text = extracted_text
            analysis.ocr_text = text
            analysis.word_count = len(text.split())
            analysis.confidence = confidence
            db.commit()

    # 1. Try Gemini
    mindmap_data = query_gemini_mindmap(text, doc.filename)
    
    # 2. Heuristic Fallback
    if not mindmap_data:
        mindmap_data = parse_mindmap_heuristics(text, doc.filename)
        
    analysis.mindmap = json.dumps(mindmap_data)
    db.commit()
    return {"doc_id": doc_id, "mindmap": mindmap_data, "nodes": mindmap_data, "source_text_length": len(text)}

@router.get("/{doc_id}")
def get_mindmap(doc_id: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    analysis = db.query(DocumentAnalysis).filter(DocumentAnalysis.document_id == doc_id).first()
    
    mindmap_data = []
    if analysis and analysis.mindmap:
        mindmap_data = json.loads(analysis.mindmap)
    else:
        # Generate on the fly if not exists
        return generate_mindmap(doc_id, db, current_user)
        
    return {"doc_id": doc_id, "mindmap": mindmap_data, "nodes": mindmap_data, "source_text_length": len(text)}
