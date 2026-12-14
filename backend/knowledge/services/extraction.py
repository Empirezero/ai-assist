import io
import os
import re
from dataclasses import dataclass
from pathlib import Path
from statistics import median

import pymupdf
import pytesseract
from docx import Document as DocxDocument
from docx.table import Table
from docx.text.paragraph import Paragraph
from PIL import Image


class ExtractionError(Exception):
    pass


@dataclass
class Segment:
    text: str
    page: int | None = None
    heading: str = ""


def _clean(text: str) -> str:
    return " ".join(text.split())


OCR_MIN_CHARS = 30   # pages with less text than this (but with an image) are OCR'd
OCR_DPI = 200        # higher is more accurate but slower


def _ocr_page(page) -> str:
    cmd = os.environ.get("TESSERACT_CMD")
    if cmd:
        pytesseract.pytesseract.tesseract_cmd = cmd
    pix = page.get_pixmap(dpi=OCR_DPI)
    img = Image.open(io.BytesIO(pix.tobytes("png")))
    try:
        return _clean(pytesseract.image_to_string(img, lang=os.environ.get("OCR_LANG", "eng")))
    except pytesseract.TesseractNotFoundError:
        raise ExtractionError(
            "This PDF is scanned and needs OCR, but Tesseract was not found. "
            "Install it and set TESSERACT_CMD in .env."
        )


# ---------- PDF ----------
def extract_pdf(path) -> list[Segment]:
    pages = []  # one (lines, ocr_text) pair per page
    with pymupdf.open(path) as doc:
        for page in doc:
            lines = []
            for block in page.get_text("dict")["blocks"]:
                if block["type"] != 0:  # 0 = text block
                    continue
                for line in block["lines"]:
                    spans = line["spans"]
                    text = _clean("".join(s["text"] for s in spans))
                    if not text:
                        continue
                    size = max(s["size"] for s in spans)
                    bold = all(s["flags"] & 16 for s in spans)
                    lines.append((text, size, bold))

            ocr_text = None
            chars = sum(len(t) for t, _, _ in lines)
            if chars < OCR_MIN_CHARS and page.get_images():
                ocr_text = _ocr_page(page)   # scanned page: no text layer
            pages.append((lines, ocr_text))

    all_sizes = [size for lines, _ in pages for _, size, _ in lines]
    body_size = median(all_sizes) if all_sizes else 0

    def is_heading(text, size, bold):
        if len(text) > 120:
            return False
        if size >= body_size * 1.15:
            return True
        return bold and len(text) < 80 and not text.endswith(".")

    segments, heading = [], ""
    for page_num, (lines, ocr_text) in enumerate(pages, start=1):
        if ocr_text:
            segments.append(Segment(ocr_text, page_num, heading))
            continue

        buffer = []

        def flush():
            if buffer:
                segments.append(Segment(" ".join(buffer), page_num, heading))
                buffer.clear()

        for text, size, bold in lines:
            if is_heading(text, size, bold):
                flush()
                heading = text
            else:
                buffer.append(text)
        flush()

    if not segments:
        raise ExtractionError("No text could be extracted from this PDF, even with OCR.")
    return segments


# ---------- Word ----------
def _is_docx_heading(para, text: str) -> bool:
    style = para.style.name if para.style is not None else ""
    if style.startswith("Heading") or style == "Title":
        return True
    # Fallback for documents that fake headings with formatting
    if len(text) > 100 or text.endswith((".", ",", ";", ":")):
        return False
    runs = [r for r in para.runs if r.text.strip()]
    if not runs:
        return False
    style_bold = bool(para.style is not None and para.style.font.bold)
    all_bold = all(r.bold or (r.bold is None and style_bold) for r in runs)
    letters = [c for c in text if c.isalpha()]
    all_caps = len(letters) >= 3 and all(c.isupper() for c in letters)
    return all_bold or all_caps

import re

def _ocr_page(page) -> str:
    ...
    text = pytesseract.image_to_string(img, lang=os.environ.get("OCR_LANG", "eng"))
    # keep only lines that look like real text
    good = [ln for ln in text.splitlines()
            if len(re.findall(r"[A-Za-z]{3,}", ln)) >= 3]
    return _clean(" ".join(good))


def extract_docx(path) -> list[Segment]:
    doc = DocxDocument(path)
    segments, buffer, heading = [], [], ""

    def flush():
        if buffer:
            segments.append(Segment(" ".join(buffer), None, heading))
            buffer.clear()

    for child in doc.element.body.iterchildren():  # keeps paragraphs and tables in order
        if child.tag.endswith("}p"):
            para = Paragraph(child, doc)
            text = _clean(para.text)
            if not text:
                continue
            if _is_docx_heading(para, text):
                flush()
                heading = text
            else:
                buffer.append(text)
        elif child.tag.endswith("}tbl"):
            flush()  # close any text before the table
            table = Table(child, doc)
            rows = [[_clean(c.text) for c in row.cells] for row in table.rows]
            if len(rows) > 1:
                header = rows[0]
                for row in rows[1:]:
                    pairs = [f"{h}: {v}" for h, v in zip(header, row) if v]
                    if pairs:
                        # each row becomes its own segment, so it gets its own chunk
                        segments.append(Segment("; ".join(pairs) + ".", None, heading))
            else:
                for row in rows:
                    buffer.append(" | ".join(c for c in row if c))
    flush()

    if not segments:
        raise ExtractionError("No text found in the Word document.")
    return segments


# ---------- Plain text ----------
def extract_txt(path) -> list[Segment]:
    text = Path(path).read_text(encoding="utf-8", errors="ignore")
    if not text.strip():
        raise ExtractionError("The text file is empty.")
    return [Segment(text.strip())]


# ---------- Dispatcher ----------
def extract(path) -> list[Segment]:
    suffix = Path(path).suffix.lower()
    handlers = {".pdf": extract_pdf, ".docx": extract_docx, ".txt": extract_txt}
    if suffix not in handlers:
        raise ExtractionError(f"Unsupported file type: {suffix}")
    return handlers[suffix](path)