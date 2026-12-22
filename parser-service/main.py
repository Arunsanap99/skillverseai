import asyncio
from fastapi import FastAPI, File, UploadFile, HTTPException
from parser import extract_pdf, extract_docx

app = FastAPI(title="SkillVerse Resume Parser Service", version="2.0.0")

MAX_FILE_BYTES = 5 * 1024 * 1024  # 5 MB
PARSE_TIMEOUT_SEC = 25.0


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/parse")
async def parse_resume(file: UploadFile = File(...)):
    content = await file.read()
    if len(content) > MAX_FILE_BYTES:
        raise HTTPException(status_code=413, detail="File exceeds 5 MB limit.")

    filename = (file.filename or "").lower()
    mime = (file.content_type or "").lower()

    try:
        if filename.endswith(".pdf") or "pdf" in mime:
            result = await asyncio.wait_for(asyncio.to_thread(extract_pdf, content), timeout=PARSE_TIMEOUT_SEC)
        elif filename.endswith(".docx") or "wordprocessingml" in mime:
            result = await asyncio.wait_for(asyncio.to_thread(extract_docx, content), timeout=PARSE_TIMEOUT_SEC)
        else:
            raise HTTPException(status_code=400, detail="Unsupported file type. Upload PDF or DOCX.")
        return {"success": True, **result}
    except asyncio.TimeoutError:
        raise HTTPException(status_code=504, detail="Resume parsing timed out (25s limit).")
    except ValueError as err:
        raise HTTPException(status_code=422, detail=str(err))
    except Exception as err:
        raise HTTPException(status_code=500, detail=f"Parser failure: {err}")
