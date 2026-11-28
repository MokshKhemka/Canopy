"""Generate the site's one-page project overview. Requires reportlab."""
from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import reportlab

FONTS = Path(reportlab.__file__).parent / 'fonts'
pdfmetrics.registerFont(TTFont('CanopySans', str(FONTS / 'Vera.ttf')))
pdfmetrics.registerFont(TTFont('CanopyBold', str(FONTS / 'VeraBd.ttf')))
pdfmetrics.registerFontFamily('CanopySans', normal='CanopySans', bold='CanopyBold')

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'public/assets/canopy-executive-overview.pdf'
INK = colors.HexColor('#253b2d')
MUTED = colors.HexColor('#586c4c')
PAPER = colors.HexColor('#edf0e2')
LINE = colors.HexColor('#b2c0a1')
LIGHT = colors.HexColor('#dce6cb')
STYLES = {
    'title': ParagraphStyle('title', fontName='CanopySans', fontSize=34, leading=34, textColor=INK, spaceAfter=18),
    'intro': ParagraphStyle('intro', fontName='CanopySans', fontSize=11, leading=16, textColor=MUTED),
    'heading': ParagraphStyle('heading', fontName='CanopyBold', fontSize=11, leading=15, textColor=INK, spaceAfter=9),
    'body': ParagraphStyle('body', fontName='CanopySans', fontSize=9.5, leading=13, textColor=MUTED, spaceAfter=8),
    'metric': ParagraphStyle('metric', fontName='CanopySans', fontSize=24, leading=28, textColor=INK),
    'label': ParagraphStyle('label', fontName='CanopySans', fontSize=8, leading=12, textColor=MUTED),
    'note': ParagraphStyle('note', fontName='CanopySans', fontSize=8, leading=12, textColor=MUTED),
}

def p(text, style='body'):
    return Paragraph(text, STYLES[style])

def block(title, text):
    return [p(title, 'heading'), p(text)]

def page_frame(canvas, doc):
    width, height = A4
    canvas.saveState()
    canvas.setFillColor(PAPER)
    canvas.rect(0, 0, width, height, fill=1, stroke=0)
    canvas.setStrokeColor(INK)
    canvas.setLineWidth(1.6)
    path = canvas.beginPath()
    path.moveTo(42, height-69)
    path.curveTo(55, height-43, 65, height-43, 78, height-69)
    path.curveTo(65, height-59, 55, height-59, 42, height-69)
    canvas.drawPath(path)
    canvas.line(60, height-64, 60, height-80)
    canvas.setFillColor(INK)
    canvas.setFont('CanopyBold', 28)
    canvas.drawString(88, height-73, 'canopy')
    canvas.setFont('CanopySans', 8)
    canvas.setFillColor(MUTED)
    canvas.drawRightString(width-40, height-62, 'PROJECT OVERVIEW')
    canvas.drawRightString(width-40, height-76, 'Veridian / by team Canopy')
    canvas.setStrokeColor(LINE)
    canvas.setLineWidth(.6)
    canvas.line(40, 53, width-40, 53)
    canvas.setFont('CanopySans', 7)
    canvas.drawString(40, 38, 'Source: team-supplied Canopy project brief. Design and ecological research context.')
    canvas.restoreState()

story = [p('Veridian.<br/>A forest, heard.', 'title'), p('Veridian is a bioacoustic field-node concept created by team Canopy, turning local soundscape changes into contextual signals for conservation teams.', 'intro'), Spacer(1, 22)]
metrics = Table([[p('Sense', 'metric'), p('Context', 'metric'), p('Review', 'metric'), p('Insight', 'metric')], [p('acoustic input', 'label'), p('site baseline', 'label'), p('human interpretation', 'label'), p('ecological questions', 'label')]], colWidths=[128.8]*4)
metrics.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),LIGHT),('LEFTPADDING',(0,0),(-1,-1),14),('RIGHTPADDING',(0,0),(-1,-1),10),('TOPPADDING',(0,0),(-1,0),14),('BOTTOMPADDING',(0,1),(-1,-1),14)]))
story += [metrics, Spacer(1, 18)]
content = Table([
    [block('THE QUESTION', 'Species presence and abundance tell an essential part of the story. Veridian explores how acoustic relationships can add context: what responds, what overlaps and how a familiar rhythm changes.'), block('THE APPROACH', 'MEMS microphones and an ESP32-S3 process acoustic features locally. A site-specific baseline supports anomaly review. Lightweight alerts travel through LoRaWAN to a gateway and a human review dashboard.')],
    [block('THE LANDSCAPE', '<b>Rajaji National Park, Uttarakhand, India.</b><br/>The Shivalik forest landscape brings the ecological question into focus. Time of day, weather, habitat and nearby activity all shape what a listening node hears.'), block('THE CONTEXT', 'A useful signal belongs to a place. Site history and environmental conditions give an acoustic change meaning, while local knowledge helps connect an observation to a question worth investigating.')],
    [block('FIELD DESIGN', 'A 5V / 6W solar panel, rechargeable power, a protected enclosure and non-permanent strap mounting are part of the design. Local processing reduces the need for continuous raw-audio transmission.'), block('THE PURPOSE', 'Give conservation teams a better starting point for investigating change. Veridian aims to focus attention, extend monitoring effort and keep ecological interpretation and decisions in human hands.')],
], colWidths=[257.6,257.6])
content.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(0,-1),0),('RIGHTPADDING',(0,0),(0,-1),20),('LEFTPADDING',(1,0),(1,-1),20),('RIGHTPADDING',(1,0),(1,-1),0),('TOPPADDING',(0,0),(-1,-1),6),('BOTTOMPADDING',(0,0),(-1,-1),8),('LINEBEFORE',(1,0),(1,-1),.5,LINE)]))
story += [content, Spacer(1, 12), p('Design principle: listen with minimum intrusion, share only useful context and keep decisions with the people protecting the landscape.', 'note')]
DEST.parent.mkdir(parents=True, exist_ok=True)
doc = SimpleDocTemplate(str(DEST), pagesize=A4, rightMargin=40, leftMargin=40, topMargin=115, bottomMargin=68, title='Veridian | Project Overview', author='Canopy', subject='Acoustic field-node design and the Rajaji landscape')
doc.build(story, onFirstPage=page_frame, onLaterPages=page_frame)
print(DEST)
