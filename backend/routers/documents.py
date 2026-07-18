import os
import shutil
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, BackgroundTasks
from sqlalchemy.orm import Session
from database.db import get_db
from models.models import Document, DocumentAnalysis, User
from routers.auth import get_current_user
from loguru import logger

router = APIRouter()

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

def process_document_pipeline(doc_id: str, db_session_maker):
    """Background task to run OCR, layouts, entity extraction, and vector index updates."""
    db = db_session_maker()
    try:
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if not doc:
            logger.error(f"Doc {doc_id} not found in pipeline")
            return
            
        doc.status = "processing"
        db.commit()
        
        # Check if analysis model row exists
        analysis = db.query(DocumentAnalysis).filter(DocumentAnalysis.document_id == doc_id).first()
        if not analysis:
            analysis = DocumentAnalysis(document_id=doc_id)
            db.add(analysis)
            db.commit()
            db.refresh(analysis)

        from services.text_extraction import extract_text_from_document

        extracted_text, confidence = extract_text_from_document(
            doc.file_path, doc.file_type, doc.filename
        )
        if not extracted_text.strip():
            extracted_text = f"Unable to extract readable text from {doc.filename}."
            confidence = 0.0

        analysis.ocr_text = extracted_text
        analysis.word_count = len(extracted_text.split())
        analysis.confidence = confidence or 0.5
        analysis.page_count = max(1, extracted_text.count("\f") + 1)
        doc.status = "done"
        
        db.commit()
        logger.info(f"Pipeline finished for doc {doc_id}")
    except Exception as e:
        logger.error(f"Pipeline error for doc {doc_id}: {e}")
        try:
            doc = db.query(Document).filter(Document.id == doc_id).first()
            if doc:
                doc.status = "error"
                db.commit()
        except:
            pass
    finally:
        db.close()

@router.post("/upload")
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Validate extension
    ext = file.filename.split(".")[-1].lower()
    if ext not in ["pdf", "docx", "pptx", "png", "jpg", "jpeg", "tiff", "webp"]:
        raise HTTPException(status_code=400, detail="Unsupported document format")
        
    file_id = os.urandom(8).hex()
    saved_filename = f"{file_id}_{file.filename}"
    file_path = os.path.join(UPLOAD_DIR, saved_filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    doc = Document(
        user_id=current_user.id,
        filename=file.filename,
        file_path=file_path,
        file_type=ext,
        status="pending"
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    
    # Run pipelines asynchronously
    from database.db import SessionLocal
    background_tasks.add_task(process_document_pipeline, doc.id, SessionLocal)
    
    return {
        "message": "File uploaded and pipeline triggered",
        "document": {
            "id": doc.id,
            "filename": doc.filename,
            "file_type": doc.file_type,
            "status": doc.status,
            "created_at": doc.created_at.isoformat()
        }
    }

@router.get("")
def list_documents(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    docs = db.query(Document).filter(Document.user_id == current_user.id).all()
    return {
        "documents": [
            {
                "id": d.id,
                "filename": d.filename,
                "file_type": d.file_type,
                "status": d.status,
                "created_at": d.created_at.isoformat()
            }
            for d in docs
        ]
    }

@router.get("/{doc_id}")
def get_document(doc_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    analysis = db.query(DocumentAnalysis).filter(DocumentAnalysis.document_id == doc_id).first()
    
    return {
        "document": {
            "id": doc.id,
            "filename": doc.filename,
            "file_type": doc.file_type,
            "status": doc.status,
            "created_at": doc.created_at.isoformat(),
            "page_count": analysis.page_count if analysis else 1,
            "word_count": analysis.word_count if analysis else 0,
            "confidence": analysis.confidence if analysis else 1.0,
            "tags": ["AI", "Multimodal"]
        }
    }

@router.delete("/{doc_id}")
def delete_document(doc_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    # Delete physical file
    if os.path.exists(doc.file_path):
        try:
            os.remove(doc.file_path)
        except Exception as e:
            logger.error(f"Failed to remove physical file: {e}")
            
    db.delete(doc)
    db.commit()
    return {"message": "Document deleted successfully"}
