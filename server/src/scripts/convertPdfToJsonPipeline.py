"""
SkillVerse AI — PDF Exam OCR & Question Extraction Pipeline
Converts scanned test question PDFs into clean, validated JSON datasets using Gemini Vision.
Includes disk-caching per page, exponential backoff, and concurrency control.
"""

import os
import sys
import json
import time
import io
import hashlib
from concurrent.futures import ThreadPoolExecutor, as_completed
import pypdf
from PIL import Image
import dotenv
from google import genai

# Load environment
dotenv.load_dotenv(os.path.join(os.path.dirname(__file__), '../../.env'))
api_key = os.getenv('GEMINI_API_KEY')
if not api_key:
    raise ValueError("GEMINI_API_KEY not found in server/.env")

client = genai.Client(api_key=api_key)

CACHE_DIR = os.path.join(os.path.dirname(__file__), '../../../scratch/ocr_cache')
os.makedirs(CACHE_DIR, exist_ok=True)

PROMPT = """You are an expert aptitude exam parser.
Extract the question from this screenshot of an aptitude exam.
If there is a data table, chart, or graph description, include it in markdown format inside the question text or format it clearly.
Extract all options (A, B, C, D), the marked or shown Correct Answer, and the explanation/feedback.

Respond strictly in valid JSON matching this schema:
{
  "question": "Full question statement (including any introductory text and markdown table if applicable)",
  "options": {
    "A": "Option text",
    "B": "Option text",
    "C": "Option text",
    "D": "Option text"
  },
  "correct_answer": "Text of the correct answer",
  "correct_option": "A or B or C or D",
  "explanation": "Explanation text or formula from feedback"
}"""

def extract_page_image(page):
    if len(page.images) == 0:
        return None
    # Use first image
    img_data = page.images[0].data
    return Image.open(io.BytesIO(img_data))

def process_page(pdf_name, page_idx, pil_img):
    cache_key = hashlib.md5(f"{pdf_name}_{page_idx}_{pil_img.size}".encode()).hexdigest()
    cache_file = os.path.join(CACHE_DIR, f"{cache_key}.json")

    if os.path.exists(cache_file):
        try:
            with open(cache_file, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception:
            pass

    # Resize if too large to speed up transfer
    w, h = pil_img.size
    if max(w, h) > 2000:
        scale = 2000 / max(w, h)
        pil_img = pil_img.resize((int(w * scale), int(h * scale)), Image.Resampling.LANCZOS)

    retries = 3
    delay = 1.0
    while retries > 0:
        try:
            res = client.models.generate_content(
                model='gemini-3.1-flash-lite',
                contents=[pil_img, PROMPT],
                config={'response_mime_type': 'application/json'}
            )
            raw = res.text.strip()
            data = json.loads(raw)
            data['_page'] = page_idx + 1

            with open(cache_file, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2)
            return data
        except Exception as e:
            retries -= 1
            if retries == 0:
                print(f"[{pdf_name}] Page {page_idx + 1} Error: {e}", file=sys.stderr)
                return None
            time.sleep(delay)
            delay *= 2

def convert_pdf_to_json(pdf_path, output_json_path, topic_name="Data Interpretation", category_name="Data Interpretation"):
    pdf_name = os.path.basename(pdf_path)
    print(f"\n==================================================================")
    print(f" Processing: {pdf_name}")
    print(f" Output Target: {output_json_path}")
    print(f"==================================================================")

    if not os.path.exists(pdf_path):
        print(f"Error: PDF not found at {pdf_path}")
        return []

    reader = pypdf.PdfReader(pdf_path)
    total_pages = len(reader.pages)
    print(f"Total Pages to Process: {total_pages}")

    pages_to_process = []
    for idx, page in enumerate(reader.pages):
        img = extract_page_image(page)
        if img:
            pages_to_process.append((idx, img))

    print(f"Extracted {len(pages_to_process)} page images.")

    results = []
    completed = 0

    # Max concurrency 5 to respect rate limits safely
    with ThreadPoolExecutor(max_workers=5) as executor:
        future_map = {
            executor.submit(process_page, pdf_name, idx, img): idx
            for idx, img in pages_to_process
        }

        for future in as_completed(future_map):
            completed += 1
            idx = future_map[future]
            try:
                res = future.result()
                if res and res.get('question'):
                    results.append(res)
            except Exception as e:
                print(f"Page {idx + 1} execution error: {e}")

            if completed % 5 == 0 or completed == len(pages_to_process):
                print(f"[{pdf_name}] Progress: {completed}/{len(pages_to_process)} pages completed ({len(results)} valid questions extracted)...")

    # Sort results by original page order
    results.sort(key=lambda x: x.get('_page', 0))

    # Clean and deduplicate questions
    cleaned_questions = []
    seen_texts = set()
    for q in results:
        q_text = q.get('question', '').strip()
        if not q_text or len(q_text) < 10:
            continue
        norm_key = "".join(q_text.lower().split())[:60]
        if norm_key in seen_texts:
            continue
        seen_texts.add(norm_key)

        cleaned_questions.append({
            "id": f"q_{len(cleaned_questions) + 1:03d}",
            "questionNumber": len(cleaned_questions) + 1,
            "category": category_name,
            "topic": topic_name,
            "question": q_text,
            "options": q.get('options', {}),
            "correct_answer": q.get('correct_answer', ''),
            "correct_option": q.get('correct_option', ''),
            "explanation": q.get('explanation', ''),
            "sourceFile": pdf_name
        })

    with open(output_json_path, 'w', encoding='utf-8') as f:
        json.dump(cleaned_questions, f, indent=2, ensure_ascii=False)

    print(f"✓ Completed {pdf_name}: {len(cleaned_questions)} unique questions saved to {output_json_path}")
    return cleaned_questions

if __name__ == '__main__':
    target = sys.argv[1] if len(sys.argv) > 1 else r"F:\DocScanner 29 Nov 2026 3-24 pm.pdf"
    out_file = sys.argv[2] if len(sys.argv) > 2 else r"F:\SkillVerse_DI_Line_Graphs.json"
    topic = sys.argv[3] if len(sys.argv) > 3 else "Line Graphs and Trends"
    convert_pdf_to_json(target, out_file, topic_name=topic)
