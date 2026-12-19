"""
SkillVerse AI — Study Studio Document Ingestion, OCR, Office Conversion & ChromaDB RAG Worker
Invoked strictly by the authenticated Express backend via ai-study-env Python 3.12.
"""

import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

os.environ.setdefault("ANONYMIZED_TELEMETRY", "False")

EMBEDDING_MODEL = "all-MiniLM-L6-v2"
EMBEDDING_DIM = 384
COLLECTION_NAME = "study_chunks_v1_minilm384"
TESSERACT_CMD = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
SOFFICE_CMD = r"C:\Program Files\LibreOffice\program\soffice.com"

_MODEL_CACHE = None


def emit_stage(stage: str):
    print(f"STAGE:{stage}", file=sys.stderr, flush=True)


def get_embedder():
    global _MODEL_CACHE
    if _MODEL_CACHE is None:
        from sentence_transformers import SentenceTransformer

        _MODEL_CACHE = SentenceTransformer(EMBEDDING_MODEL)
    return _MODEL_CACHE


def get_collection(chroma_dir: str):
    import time
    import chromadb
    from chromadb.config import Settings

    os.makedirs(chroma_dir, exist_ok=True)
    last_err = None
    for attempt in range(4):
        try:
            client = chromadb.PersistentClient(
                path=chroma_dir,
                settings=Settings(anonymized_telemetry=False),
            )
            return client.get_or_create_collection(
                name=COLLECTION_NAME,
                metadata={
                    "hnsw:space": "cosine",
                    "embedding_model": EMBEDDING_MODEL,
                    "embedding_dim": EMBEDDING_DIM,
                },
            )
        except Exception as exc:
            last_err = exc
            time.sleep(0.4 * (attempt + 1))
    raise last_err


def configure_tesseract():
    import pytesseract

    if os.path.exists(TESSERACT_CMD):
        pytesseract.pytesseract.tesseract_cmd = TESSERACT_CMD
    return pytesseract


def extract_pdf_pages(pdf_path: str):
    import pymupdf
    from PIL import Image
    import io

    pytesseract = configure_tesseract()
    doc = pymupdf.open(pdf_path)
    pages = []
    used_ocr = False

    for idx, page in enumerate(doc):
        page_num = idx + 1
        text = (page.get_text("text") or "").strip()
        heading = ""
        for line in text.splitlines():
            clean = line.strip()
            if 3 <= len(clean) <= 90:
                heading = clean
                break

        if len(text) < 25:
            if not used_ocr:
                emit_stage("running_ocr")
                used_ocr = True
            pix = page.get_pixmap(dpi=200)
            img = Image.open(io.BytesIO(pix.tobytes("png")))
            ocr_text = (pytesseract.image_to_string(img, lang="eng+hin") or "").strip()
            if ocr_text:
                text = ocr_text
                if not heading:
                    for line in text.splitlines():
                        clean = line.strip()
                        if 3 <= len(clean) <= 90:
                            heading = clean
                            break

        pages.append({"page": page_num, "heading": heading, "text": text})

    doc.close()
    return pages, used_ocr


def extract_image_pages(img_path: str):
    from PIL import Image

    emit_stage("running_ocr")
    pytesseract = configure_tesseract()
    img = Image.open(img_path)
    text = (pytesseract.image_to_string(img, lang="eng+hin") or "").strip()
    heading = ""
    for line in text.splitlines():
        clean = line.strip()
        if 3 <= len(clean) <= 90:
            heading = clean
            break
    return [{"page": 1, "heading": heading, "text": text}], True


def convert_office_to_pdf(src_path: str, preview_pdf_path: str):
    if not os.path.exists(SOFFICE_CMD):
        raise RuntimeError(f"LibreOffice soffice.com not found at {SOFFICE_CMD}")
    with tempfile.TemporaryDirectory() as tmp_dir:
        proc = subprocess.run(
            [
                SOFFICE_CMD,
                "--headless",
                "--norestore",
                "--convert-to",
                "pdf",
                "--outdir",
                tmp_dir,
                src_path,
            ],
            capture_output=True,
            text=True,
            timeout=120,
        )
        pdfs = list(Path(tmp_dir).glob("*.pdf"))
        if proc.returncode != 0 or not pdfs:
            raise RuntimeError(
                f"LibreOffice conversion failed: {proc.stderr or proc.stdout}"
            )
        os.makedirs(os.path.dirname(preview_pdf_path), exist_ok=True)
        shutil.copy2(str(pdfs[0]), preview_pdf_path)
    return preview_pdf_path


def extract_text_pages(txt_path: str):
    raw = Path(txt_path).read_text(encoding="utf-8", errors="replace").strip()
    if not raw:
        return [], False
    pages = []
    step = 1800
    for i in range(0, len(raw), step):
        segment = raw[i : i + step].strip()
        heading = ""
        for line in segment.splitlines():
            clean = line.lstrip("#").strip()
            if 3 <= len(clean) <= 90:
                heading = clean
                break
        pages.append({"page": len(pages) + 1, "heading": heading, "text": segment})
    return pages, False


def chunk_pages(pages, chunk_size=750, overlap=120):
    chunks = []
    for p in pages:
        text = (p.get("text") or "").strip()
        if not text:
            continue
        start = 0
        while start < len(text):
            end = min(len(text), start + chunk_size)
            piece = text[start:end].strip()
            if piece:
                chunks.append(
                    {
                        "page": p["page"],
                        "heading": p.get("heading") or f"Page {p['page']}",
                        "text": piece,
                        "chunkIndex": len(chunks),
                    }
                )
            if end >= len(text):
                break
            start = max(start + 1, end - overlap)
    return chunks


def cmd_ingest(args):
    src = args.input
    ext = Path(src).suffix.lower()
    emit_stage("extracting_text")

    used_ocr = False
    preview_pdf = args.preview_pdf
    if ext == ".pdf":
        pages, used_ocr = extract_pdf_pages(src)
    elif ext in (".png", ".jpg", ".jpeg"):
        pages, used_ocr = extract_image_pages(src)
    elif ext in (".docx", ".pptx"):
        if not preview_pdf:
            preview_pdf = str(Path(src).with_suffix(".preview.pdf"))
        convert_office_to_pdf(src, preview_pdf)
        pages, used_ocr = extract_pdf_pages(preview_pdf)
    elif ext in (".txt", ".md"):
        pages, used_ocr = extract_text_pages(src)
    else:
        raise ValueError(f"Unsupported file extension: {ext}")

    total_chars = sum(len((p.get("text") or "").strip()) for p in pages)
    if total_chars < 10:
        raise ValueError(
            "No readable text could be extracted from this document (even after OCR)."
        )

    emit_stage("chunking")
    chunks = chunk_pages(pages)
    if not chunks:
        raise ValueError("Document produced zero indexable text chunks.")

    emit_stage("generating_embeddings")
    embedder = get_embedder()
    texts = [c["text"] for c in chunks]
    vectors = embedder.encode(texts, normalize_embeddings=True).tolist()

    emit_stage("indexing")
    col = get_collection(args.chroma_dir)
    # Remove any prior vectors for this document owned by this user
    col.delete(
        where={"$and": [{"userId": args.user_id}, {"documentId": args.document_id}]}
    )

    ids = [f"{args.user_id}__{args.document_id}__{c['chunkIndex']}" for c in chunks]
    metadatas = [
        {
            "userId": args.user_id,
            "workspaceId": args.workspace_id or "",
            "documentId": args.document_id,
            "title": args.title or Path(src).name,
            "page": int(c["page"]),
            "heading": str(c["heading"])[:120],
            "chunkIndex": int(c["chunkIndex"]),
        }
        for c in chunks
    ]
    col.upsert(ids=ids, embeddings=vectors, documents=texts, metadatas=metadatas)

    result = {
        "ok": True,
        "documentId": args.document_id,
        "pageCount": len(pages),
        "chunkCount": len(chunks),
        "usedOcr": used_ocr,
        "totalChars": total_chars,
        "embeddingModel": EMBEDDING_MODEL,
        "embeddingDim": EMBEDDING_DIM,
        "previewPdf": preview_pdf if preview_pdf and os.path.exists(preview_pdf) else None,
        "pages": [
            {"page": p["page"], "heading": p["heading"], "text": p["text"][:8000]}
            for p in pages
        ],
    }
    Path(args.output_json).write_text(json.dumps(result, ensure_ascii=False), encoding="utf-8")
    print(json.dumps({"ok": True, "pageCount": len(pages), "chunkCount": len(chunks), "usedOcr": used_ocr}))


def cmd_query(args):
    col = get_collection(args.chroma_dir)
    embedder = get_embedder()
    q_vec = embedder.encode([args.query], normalize_embeddings=True).tolist()

    filters = [{"userId": args.user_id}]
    if args.document_id:
        filters.append({"documentId": args.document_id})
    elif args.workspace_id:
        filters.append({"workspaceId": args.workspace_id})

    where_clause = filters[0] if len(filters) == 1 else {"$and": filters}
    res = col.query(
        query_embeddings=q_vec,
        n_results=max(1, min(12, int(args.top_k or 5))),
        where=where_clause,
        include=["documents", "metadatas", "distances"],
    )

    docs = (res.get("documents") or [[]])[0]
    metas = (res.get("metadatas") or [[]])[0]
    dists = (res.get("distances") or [[]])[0]

    chunks = []
    for text, meta, dist in zip(docs, metas, dists):
        score = max(0.0, 1.0 - float(dist)) if dist is not None else 0.0
        chunks.append(
            {
                "documentId": meta.get("documentId", ""),
                "title": meta.get("title", ""),
                "workspaceId": meta.get("workspaceId", ""),
                "page": int(meta.get("page", 1)),
                "heading": meta.get("heading", ""),
                "excerpt": text,
                "score": round(score, 4),
            }
        )
    print(json.dumps({"ok": True, "chunks": chunks}, ensure_ascii=False))


def cmd_delete(args):
    col = get_collection(args.chroma_dir)
    col.delete(
        where={"$and": [{"userId": args.user_id}, {"documentId": args.document_id}]}
    )
    print(json.dumps({"ok": True, "deletedDocumentId": args.document_id}))


def _md_to_simple_html(title: str, md_text: str) -> str:
    import html as _html
    import re

    lines = (md_text or "").splitlines()
    out = [f"<h1>{_html.escape(title or 'Study Notes')}</h1>"]
    in_code = False
    code_buf = []
    in_list = False

    def close_list():
        nonlocal in_list
        if in_list:
            out.append("</ul>")
            in_list = False

    def fmt_inline(s: str) -> str:
        esc = _html.escape(s)
        esc = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", esc)
        esc = re.sub(r"`([^`]+)`", r"<code>\1</code>", esc)
        return esc

    for raw in lines:
        s = raw.strip()
        if s.startswith("```"):
            close_list()
            if not in_code:
                in_code = True
                code_buf = []
            else:
                in_code = False
                out.append(f"<pre>{_html.escape(chr(10).join(code_buf))}</pre>")
            continue
        if in_code:
            code_buf.append(raw)
            continue
        if not s:
            close_list()
            continue
        if s.startswith("### "):
            close_list()
            out.append(f"<h3>{fmt_inline(s[4:])}</h3>")
        elif s.startswith("## "):
            close_list()
            out.append(f"<h2>{fmt_inline(s[3:])}</h2>")
        elif s.startswith("# "):
            close_list()
            out.append(f"<h2>{fmt_inline(s[2:])}</h2>")
        elif re.match(r"^[-*]\s+", s) or re.match(r"^\d+\.\s+", s):
            if not in_list:
                out.append("<ul>")
                in_list = True
            item = re.sub(r"^([-*]|\d+\.)\s+", "", s)
            out.append(f"<li>{fmt_inline(item)}</li>")
        else:
            close_list()
            out.append(f"<p>{fmt_inline(s)}</p>")

    close_list()
    if in_code and code_buf:
        out.append(f"<pre>{_html.escape(chr(10).join(code_buf))}</pre>")
    return "\n".join(out)


def cmd_export_pdf(args):
    import pymupdf

    payload = json.loads(Path(args.input_json).read_text(encoding="utf-8"))
    title = str(payload.get("title") or "Study Notes")
    content = str(payload.get("content") or "")
    body_html = _md_to_simple_html(title, content)

    font_css = "body { font-family: sans-serif; }"
    archive = None
    fonts_dir = Path(r"C:\Windows\Fonts")
    if (fonts_dir / "Nirmala.ttc").exists():
        archive = pymupdf.Archive(str(fonts_dir))
        font_css = """
        @font-face {
            font-family: 'NirmalaUI';
            src: url('Nirmala.ttc');
        }
        body { font-family: 'NirmalaUI', sans-serif; }
        """

    css = f"""
    {font_css}
    body {{ font-size: 11pt; line-height: 1.55; color: #111827; }}
    h1 {{ font-size: 18pt; color: #4C1D95; border-bottom: 1.5px solid #DDD6FE; padding-bottom: 6px; margin-bottom: 12px; }}
    h2 {{ font-size: 13.5pt; color: #1E1B4B; margin-top: 14px; margin-bottom: 6px; }}
    h3 {{ font-size: 11.5pt; color: #312E81; margin-top: 10px; margin-bottom: 4px; }}
    p {{ margin: 6px 0; }}
    ul {{ margin: 6px 0 8px 18px; }}
    li {{ margin: 3px 0; }}
    code {{ background: #F3F4F6; padding: 1px 4px; border-radius: 3px; font-family: monospace; font-size: 9.5pt; }}
    pre {{ background: #F8FAFC; border: 1px solid #E2E8F0; padding: 8px; border-radius: 6px; font-family: monospace; font-size: 9pt; white-space: pre-wrap; }}
    """

    story = pymupdf.Story(html=body_html, user_css=css, archive=archive)
    writer = pymupdf.DocumentWriter(args.output_pdf)
    mediabox = pymupdf.paper_rect("a4")
    where = mediabox + (42, 42, -42, -42)
    more = True
    while more:
        dev = writer.begin_page(mediabox)
        more, _ = story.place(where)
        story.draw(dev, None)
        writer.end_page()
    writer.close()
    print(json.dumps({"ok": True, "outputPdf": args.output_pdf}))


def main():
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_in = sub.add_parser("ingest")
    p_in.add_argument("--input", required=True)
    p_in.add_argument("--output-json", required=True)
    p_in.add_argument("--chroma-dir", required=True)
    p_in.add_argument("--user-id", required=True)
    p_in.add_argument("--workspace-id", default="")
    p_in.add_argument("--document-id", required=True)
    p_in.add_argument("--title", default="")
    p_in.add_argument("--preview-pdf", default="")

    p_q = sub.add_parser("query")
    p_q.add_argument("--chroma-dir", required=True)
    p_q.add_argument("--user-id", required=True)
    p_q.add_argument("--query", required=True)
    p_q.add_argument("--document-id", default="")
    p_q.add_argument("--workspace-id", default="")
    p_q.add_argument("--top-k", type=int, default=5)

    p_del = sub.add_parser("delete")
    p_del.add_argument("--chroma-dir", required=True)
    p_del.add_argument("--user-id", required=True)
    p_del.add_argument("--document-id", required=True)

    p_pdf = sub.add_parser("export_pdf")
    p_pdf.add_argument("--input-json", required=True)
    p_pdf.add_argument("--output-pdf", required=True)

    args = parser.parse_args()
    if args.cmd == "ingest":
        cmd_ingest(args)
    elif args.cmd == "query":
        cmd_query(args)
    elif args.cmd == "delete":
        cmd_delete(args)
    elif args.cmd == "export_pdf":
        cmd_export_pdf(args)


if __name__ == "__main__":
    main()
