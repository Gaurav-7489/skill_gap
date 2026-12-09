"""Create synthetic files for local demonstrations and browser tests."""

from pathlib import Path

import pymupdf
from docx import Document

LINES = [
    "Avery Morgan", "avery@example.com", "",
    "Summary", "BCA student focused on database-backed web applications.", "",
    "Education", "BCA, Example College", "",
    "Skills", "Python, FastAPI, SQL, Git, HTML, CSS, Communication", "",
    "Projects", "Worked on a library checkout project using Python and SQLite.",
    "Built a form to record book loans and tested duplicate submissions.",
]


def main():
    output = Path(__file__).resolve().parents[1] / "var"
    output.mkdir(exist_ok=True)
    docx = Document()
    for line in LINES:
        docx.add_paragraph(line)
    docx.save(output / "demo-resume.docx")
    with pymupdf.open() as pdf:
        pdf.new_page().insert_text((50, 65), "\n".join(LINES), fontsize=11)
        pdf.save(output / "demo-resume.pdf")


if __name__ == "__main__":
    main()
