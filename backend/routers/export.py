import io
import csv
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from database.db import get_db
from models.models import Document, DocumentAnalysis
from routers.auth import get_current_user

router = APIRouter()

@router.get("/csv/{doc_id}")
def export_csv(doc_id: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    analysis = db.query(DocumentAnalysis).filter(DocumentAnalysis.document_id == doc_id).first()
    ocr_text = analysis.ocr_text if analysis else "No OCR text extracted yet"
    
    # Generate CSV in memory
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Filename", "FileType", "WordCount", "Confidence", "OCRText"])
    writer.writerow([doc.filename, doc.file_type, analysis.word_count if analysis else 0, analysis.confidence if analysis else 1.0, ocr_text[:1000]])
    
    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode("utf-8")),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=analysis_{doc_id}.csv"}
    )

@router.get("/pdf/{doc_id}")
def export_pdf(doc_id: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    analysis = db.query(DocumentAnalysis).filter(DocumentAnalysis.document_id == doc_id).first()
    ocr_text = analysis.ocr_text if analysis else "No OCR text extracted yet"
    
    # Generate simple text report in memory
    buffer = io.BytesIO()
    # Simple TXT layout formatted as a fallback PDF stream
    report = f"""DocMind AI Research Summary Report
======================================
Filename: {doc.filename}
Document ID: {doc.id}
File Type: {doc.file_type.upper()}
Word Count: {analysis.word_count if analysis else 0}
Confidence: {analysis.confidence if analysis else 1.0}

OCR Text Sample:
----------------
{ocr_text[:3000]}
"""
    buffer.write(report.encode("utf-8"))
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=report_{doc_id}.pdf"}
    )
