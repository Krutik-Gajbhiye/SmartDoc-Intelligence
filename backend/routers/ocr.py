import os
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database.db import get_db
from models.models import Document, DocumentAnalysis
from routers.auth import get_current_user
from services.text_extraction import extract_text_from_document, is_placeholder_text
from loguru import logger

router = APIRouter()


def _ensure_extracted_text(doc: Document, analysis: DocumentAnalysis, db: Session) -> str:
    """Return real OCR text, re-extracting when missing or placeholder."""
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
            logger.info(f"Re-extracted text for document {doc.id} ({len(text)} chars)")
    return text


@router.post("/extract/{doc_id}")
def extract_ocr(doc_id: str, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    analysis = db.query(DocumentAnalysis).filter(DocumentAnalysis.document_id == doc_id).first()
    if not analysis:
        analysis = DocumentAnalysis(document_id=doc_id)
        db.add(analysis)
        db.commit()
        db.refresh(analysis)

    extracted_text, confidence = extract_text_from_document(
        doc.file_path, doc.file_type, doc.filename
    )

    if not extracted_text.strip():
        logger.warning(f"No text extracted for {doc.filename} at {doc.file_path}")
        extracted_text = f"No readable text could be extracted from {doc.filename}."

    analysis.ocr_text = extracted_text
    analysis.word_count = len(extracted_text.split())
    analysis.confidence = confidence
    db.commit()

    return {
        "doc_id": doc_id,
        "text": extracted_text,
        "word_count": analysis.word_count,
        "confidence": analysis.confidence,
    }


@router.get("/text/{doc_id}")
def get_ocr_text(doc_id: str, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    """Return stored OCR text without re-running extraction."""
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    analysis = db.query(DocumentAnalysis).filter(DocumentAnalysis.document_id == doc_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Document analysis not found")

    text = _ensure_extracted_text(doc, analysis, db)
    return {
        "doc_id": doc_id,
        "text": text,
        "word_count": analysis.word_count or len(text.split()),
        "confidence": analysis.confidence,
    }
