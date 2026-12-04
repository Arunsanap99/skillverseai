
"""
SkillVerse AI — Master Batch Runner for PDF Exam Extractions
Converts:
1. DocScanner 29 Nov 2026 3-11 pm.pdf -> SkillVerse_DI_Tables_Tabulation.json
2. DocScanner 29 Nov 2026 2-56 pm.pdf -> SkillVerse_DI_Pie_Charts.json
3. DocScanner 29 Nov 2026 1-21 pm.pdf -> SkillVerse_DI_Bar_Graphs.json
4. nija test 2.pdf -> SkillVerse_Ninja_Test_2.json
5. DocScanner 29 Nov 2026 12-58 pm.pdf -> SkillVerse_Ninja_Test_3.json
"""

import os
import sys
from convertPdfToJsonPipeline import convert_pdf_to_json

JOBS = [
    {
        "pdf": r"F:\DocScanner 29 Nov 2026 3-11 pm.pdf",
        "output": r"F:\SkillVerse_DI_Tables_Tabulation.json",
        "topic": "Tables and Tabulation",
        "category": "Data Interpretation"
    },
    {
        "pdf": r"F:\DocScanner 29 Nov 2026 2-56 pm.pdf",
        "output": r"F:\SkillVerse_DI_Pie_Charts.json",
        "topic": "Pie Charts and Sector Analysis",
        "category": "Data Interpretation"
    },
    {
        "pdf": r"F:\DocScanner 29 Nov 2026 1-21 pm.pdf",
        "output": r"F:\SkillVerse_DI_Bar_Graphs.json",
        "topic": "Bar Graphs and Charts",
        "category": "Data Interpretation"
    },
    {
        "pdf": r"F:\nija test 2.pdf",
        "output": r"F:\SkillVerse_Ninja_Test_2.json",
        "topic": "TCS Ninja Official Paper 02",
        "category": "TCS Ninja"
    },
    {
        "pdf": r"F:\DocScanner 29 Nov 2026 12-58 pm.pdf",
        "output": r"F:\SkillVerse_Ninja_Test_3.json",
        "topic": "TCS Ninja Official Paper 03",
        "category": "TCS Ninja"
    }
]

def main():
    print("Starting SkillVerse AI Master PDF Question Extraction Pipeline...")
    for idx, job in enumerate(JOBS, 1):
        print(f"\n[{idx}/{len(JOBS)}] Starting {job['topic']} from {os.path.basename(job['pdf'])}...")
        if os.path.exists(job['output']):
            print(f"Skipping already generated output: {job['output']}")
            continue
        try:
            convert_pdf_to_json(
                pdf_path=job['pdf'],
                output_json_path=job['output'],
                topic_name=job['topic'],
                category_name=job['category']
            )
        except Exception as e:
            print(f"Error processing {job['pdf']}: {e}", file=sys.stderr)

    print("\n✓ All conversions completed!")

if __name__ == '__main__':
    main()
