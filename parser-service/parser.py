"""
SkillVerse AI — Resume Text & Hyperlink Extraction (FastAPI helper)

Uses pypdf for fast text + hyperlink annotation extraction (invoking pdfplumber
only if multi-column/empty fallback is required), python-docx for DOCX files,
sanitizes non-printable control characters, and caps output at ~15,000 tokens.
"""

import io
import re
from typing import Dict, List
from pypdf import PdfReader
from docx import Document

MAX_CHARS = 60000  # ~15,000 tokens


def sanitize_text(raw: str) -> str:
    # Remove non-printable control chars except newline and tab
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", raw or "")
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    return cleaned.strip()[:MAX_CHARS]


def extract_pdf(data: bytes) -> Dict[str, object]:
    reader = PdfReader(io.BytesIO(data))
    pages_text: List[str] = []
    links: List[str] = []

    for page in reader.pages:
        text = page.extract_text() or ""
        if text:
            pages_text.append(text)
        annots = page.get("/Annots") or []
        for annot in annots:
            try:
                obj = annot.get_object()
                uri = obj.get("/A", {}).get("/URI")
                if uri and str(uri) not in links:
                    links.append(str(uri))
            except Exception:
                continue

    combined = "\n\n".join(pages_text).strip()

    # Fallback to pdfplumber if pypdf extracted very little text
    if len(combined) < 80:
        try:
            import pdfplumber

            with pdfplumber.open(io.BytesIO(data)) as pdf:
                plumber_pages = [(p.extract_text() or "") for p in pdf.pages]
                combined = "\n\n".join(plumber_pages).strip()
        except Exception:
            pass

    if not combined:
        raise ValueError("SCANNED_OR_EMPTY_PDF: No extractable text found. Use paste-text fallback.")

    return {"text": sanitize_text(combined), "links": links[:40]}


def extract_docx(data: bytes) -> Dict[str, object]:
    doc = Document(io.BytesIO(data))
    parts: List[str] = [p.text for p in doc.paragraphs if p.text and p.text.strip()]
    for table in doc.tables:
        for row in table.rows:
            row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
            if row_text:
                parts.append(row_text)

    links: List[str] = []
    for rel in doc.part.rels.values():
        if "hyperlink" in rel.reltype and rel.target_ref:
            if rel.target_ref not in links:
                links.append(rel.target_ref)

    combined = "\n".join(parts).strip()
    if not combined:
        raise ValueError("EMPTY_DOCX: No extractable text found.")

    return {"text": sanitize_text(combined), "links": links[:40]}
