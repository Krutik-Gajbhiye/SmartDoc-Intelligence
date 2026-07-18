"""Shared document text extraction for OCR, mind map, and AI pipelines."""
import os
from loguru import logger


def extract_text_from_document(file_path: str, file_type: str, filename: str = "") -> tuple[str, float]:
    """Extract text from a stored document file. Returns (text, confidence)."""
    if not file_path or not os.path.exists(file_path):
        logger.warning(f"File not found for extraction: {file_path}")
        return "", 0.0

    ext = (file_type or "").lower().lstrip(".")
    if not ext and filename and "." in filename:
        ext = filename.rsplit(".", 1)[-1].lower()

    try:
        if ext == "pdf":
            return _extract_pdf(file_path)
        if ext == "docx":
            return _extract_docx(file_path)
        if ext in ("pptx", "ppt"):
            return _extract_pptx(file_path)
        if ext in ("png", "jpg", "jpeg", "tiff", "tif", "webp"):
            return _extract_image(file_path)
        if ext in ("txt", "md", "csv", "json"):
            return _extract_plain(file_path)
    except Exception as exc:
        logger.error(f"Text extraction failed for {filename or file_path}: {exc}")

    return "", 0.0


def _extract_pdf(file_path: str) -> tuple[str, float]:
    text = ""
    try:
        import fitz  # PyMuPDF

        with fitz.open(file_path) as doc_pdf:
            for page in doc_pdf:
                text += page.get_text()
        if text.strip():
            return text.strip(), 0.97
    except ImportError:
        pass
    except Exception as exc:
        logger.warning(f"PyMuPDF extraction failed: {exc}")

    try:
        from PyPDF2 import PdfReader

        reader = PdfReader(file_path)
        for page in reader.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n"
        if text.strip():
            return text.strip(), 0.9
    except Exception as exc:
        logger.warning(f"PyPDF2 extraction failed: {exc}")

    return "", 0.0


def _extract_docx(file_path: str) -> tuple[str, float]:
    from docx import Document

    doc = Document(file_path)
    parts: list[str] = []
    for para in doc.paragraphs:
        if para.text.strip():
            parts.append(para.text.strip())
    for table in doc.tables:
        for row in table.rows:
            cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
            if cells:
                parts.append(" | ".join(cells))
    text = "\n".join(parts)
    return text, 0.95 if text.strip() else 0.0


def _extract_pptx(file_path: str) -> tuple[str, float]:
    from pptx import Presentation

    prs = Presentation(file_path)
    parts: list[str] = []
    for slide_num, slide in enumerate(prs.slides, start=1):
        slide_parts: list[str] = []
        for shape in slide.shapes:
            if hasattr(shape, "text") and shape.text.strip():
                slide_parts.append(shape.text.strip())
        if slide_parts:
            parts.append(f"Slide {slide_num}:\n" + "\n".join(slide_parts))
    text = "\n\n".join(parts)
    return text, 0.93 if text.strip() else 0.0


def _extract_image(file_path: str) -> tuple[str, float]:
    try:
        import pytesseract
        from PIL import Image

        img = Image.open(file_path)
        text = pytesseract.image_to_string(img)
        if text.strip():
            return text.strip(), 0.85
    except ImportError:
        logger.warning("pytesseract/PIL not installed; image OCR unavailable")
    except Exception as exc:
        logger.warning(f"Tesseract OCR failed: {exc}")
    return "", 0.0


def _extract_plain(file_path: str) -> tuple[str, float]:
    with open(file_path, "r", encoding="utf-8", errors="ignore") as handle:
        text = handle.read()
    return text.strip(), 1.0 if text.strip() else 0.0


def is_placeholder_text(text: str) -> bool:
    """Detect mock/placeholder OCR strings that should be re-extracted."""
    if not text or len(text.strip()) < 30:
        return True
    lowered = text.lower()
    placeholders = (
        "mocked ocr",
        "sample text parsed",
        "sample scanned document",
        "analyzed image content for",
        "standard ocr translation",
        "platform-level layoutlmv3",
    )
    return any(marker in lowered for marker in placeholders)
