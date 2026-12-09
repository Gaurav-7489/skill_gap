import io
import re
import zipfile
from pathlib import PurePath
from xml.etree.ElementTree import ParseError

import pymupdf
from defusedxml.common import DefusedXmlException
from defusedxml.ElementTree import fromstring
from docx import Document
from fastapi import HTTPException

PDF = "application/pdf"
DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
MAX_TEXT = 100_000
SECTION_ALIASES = {
    "summary": {"summary", "profile", "objective", "professional summary", "career objective", "about me"},
    "education": {"education", "academic background", "qualifications", "academics"},
    "experience": {"experience", "work experience", "professional experience", "employment", "internships"},
    "skills": {"skills", "technical skills", "core skills", "competencies", "technologies"},
    "projects": {"projects", "academic projects", "personal projects", "selected projects"},
    "certifications": {"certifications", "certificates", "training", "licenses & certifications"},
}
SECTION_NAMES = {alias: key for key, aliases in SECTION_ALIASES.items() for alias in aliases}
EMAIL = re.compile(r"\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b")
PHONE = re.compile(r"(?<![\w\d])(?:\+?\d[\d ().-]{7,19}\d)(?![\w\d])")


def clean_filename(filename: str):
    filename = PurePath(filename.replace("\\", "/")).name
    safe = re.sub(r"[^\w.() -]", "_", filename, flags=re.ASCII).strip(" .")
    extension = PurePath(safe).suffix.lower()
    return (PurePath(safe).stem[:160] or "resume") + extension


def docx_text(raw: bytes):
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        entries = archive.infolist()
        names = {item.filename for item in entries}
        if (len(entries) > 200 or sum(item.file_size for item in entries) > 32 * 1024 * 1024
                or "word/document.xml" not in names or "[Content_Types].xml" not in names
                or any("vbaproject" in name.lower() or name.startswith("word/embeddings/") for name in names)):
            raise ValueError("This DOCX contains unsupported or oversized components.")
        for item in entries:
            if item.flag_bits & 1:
                raise ValueError("Password-protected resumes are unsupported.")
            if item.filename.lower().endswith((".xml", ".rels")):
                fromstring(archive.read(item))
    document = Document(io.BytesIO(raw))
    paragraphs = [paragraph.text for paragraph in document.paragraphs]
    paragraphs.extend(" | ".join(cell.text for cell in row.cells) for table in document.tables for row in table.rows)
    return "\n".join(paragraphs)


def parse_resume(filename: str, raw: bytes):
    filename = clean_filename(filename)
    suffix = PurePath(filename).suffix
    try:
        if suffix == ".pdf" and raw.startswith(b"%PDF-"):
            with pymupdf.open(stream=raw, filetype="pdf") as document:
                if document.needs_pass or len(document) > 40:
                    raise ValueError("Upload an unlocked PDF with up to 40 pages.")
                text = "\n".join(page.get_text(sort=True) for page in document)
            media_type = PDF
        elif suffix == ".docx" and raw.startswith(b"PK\x03\x04"):
            text = docx_text(raw)
            media_type = DOCX
        else:
            raise HTTPException(415, "Upload a PDF or DOCX document with a matching file extension.")
    except (ValueError, RuntimeError, KeyError, OSError, zipfile.BadZipFile, DefusedXmlException, ParseError) as error:
        raise HTTPException(422, "The document could not be read. Try an unlocked PDF or DOCX.") from error
    text = text.replace("\x00", "").strip()[:MAX_TEXT]
    if len(re.findall(r"\w+", text)) < 3:
        raise HTTPException(422, "The resume has too little selectable text. Export a text-based PDF or DOCX.")
    return filename, media_type, text


def split_sections(text: str):
    sections: dict[str, list[str]] = {}
    current = "header"
    for line in text.splitlines():
        line = line.strip()
        if not line:
            continue
        label, separator, remainder = line.partition(":")
        key = SECTION_NAMES.get(label.strip(" -–").casefold())
        if key:
            current = key
            sections.setdefault(current, [])
            if separator and remainder.strip():
                sections[current].append(remainder.strip())
        else:
            sections.setdefault(current, []).append(line)
    return sections


def analyze_resume(text: str, skill_count: int):
    sections = split_sections(text)
    name = next((line for line in sections.get("header", [])[:3]
                 if 2 <= len(line.split()) <= 5 and all(part.replace("-", "").replace("'", "").replace(".", "").isalpha()
                                                          for part in line.split())), None)
    email = EMAIL.search(text)
    phone = next((match.group().strip() for match in PHONE.finditer(text)
                  if 10 <= sum(character.isdigit() for character in match.group()) <= 15), None)
    checks = {
        "contact": bool(email or phone),
        "education": bool(sections.get("education")),
        "experience_or_projects": bool(sections.get("experience") or sections.get("projects")),
        "skills": skill_count > 0,
        "summary": bool(sections.get("summary")),
    }
    labels = {"contact": "Add contact information", "education": "Add an education section",
              "experience_or_projects": "Describe your real work, internship or project contributions",
              "skills": "List the relevant tools and skills you can demonstrate", "summary": "Add a short role-focused summary"}
    weak = [line for key in ("experience", "projects") for line in sections.get(key, [])
            if re.match(r"^[•*\-]?\s*(responsible for|helped with|worked on|involved in)\b", line, re.I)]
    return {"name": name, "email": email.group() if email else None, "phone": phone, "sections": sections,
            "checks": checks, "completeness": 20 * sum(checks.values()),
            "suggestions": [labels[key] for key, present in checks.items() if not present],
            "weak_bullets": [{"text": line, "suggestion": "Describe your action, the approach and an outcome you can verify."}
                             for line in weak[:12]]}
