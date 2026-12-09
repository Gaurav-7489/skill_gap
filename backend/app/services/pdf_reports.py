import io
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer


def render_pdf(title: str, sections: list[tuple[str, str]], template="classic") -> bytes:
    buffer = io.BytesIO()
    styles = getSampleStyleSheet()
    accent = colors.HexColor("#1d4ed8" if template == "modern" else "#243148")
    styles["Title"].textColor = accent
    styles["Heading2"].textColor = accent
    styles["Normal"].leading = 14
    flow = [Paragraph(escape(title), styles["Title"]), Spacer(1, 3 * mm)]
    for heading, body in sections:
        if not body.strip():
            continue
        if heading:
            flow.append(Paragraph(escape(heading), styles["Heading2"]))
        for line in body.splitlines():
            if line.strip():
                flow.append(Paragraph(escape(line), styles["Normal"]))
        flow.append(Spacer(1, 3 * mm))
    SimpleDocTemplate(buffer, title=title, author="SkillBridge AI", rightMargin=22 * mm, leftMargin=22 * mm).build(flow)
    return buffer.getvalue()
