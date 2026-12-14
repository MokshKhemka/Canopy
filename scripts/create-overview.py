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
    'metric': ParagraphStyle('metric', fontName='CanopySans', fontSize=21, leading=27, textColor=INK),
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

story = [p('Veridian.<br/>A forest, heard.', 'title'), p('Small AI sensors that listen to the forest and detect early when a threatened species starts declining. Created by team Canopy for the Conrad Challenge.', 'intro'), Spacer(1, 22)]
metrics = Table([[p('Listen', 'metric'), p('Identify', 'metric'), p('Compare', 'metric'), p('Review', 'metric')], [p('bird vocalisations', 'label'), p('species record', 'label'), p('detections over time', 'label'), p('field knowledge', 'label')]], colWidths=[128.8]*4)
metrics.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),LIGHT),('LEFTPADDING',(0,0),(-1,-1),14),('RIGHTPADDING',(0,0),(-1,-1),10),('TOPPADDING',(0,0),(-1,0),14),('BOTTOMPADDING',(0,1),(-1,-1),14)]))
story += [metrics, Spacer(1, 18)]
content = Table([
    [block('THE PROBLEM', 'A short field visit records one moment. Threatened species need sustained attention, and changes can develop between visits. Repeated listening adds a longer record to the observations made by people on the ground.'), block('HOW IT WORKS', 'Microphones capture bird vocalisations. AI recognition connects calls to a species. Repeated observations show how detections change over time. A sustained drop becomes a signal for human review and field investigation.')],
    [block('THE NODE', 'An INMP441 digital microphone captures birdsong. A Heltec WiFi LoRa 32 V4 provides node control and radio connectivity. A flat LiPo battery stores energy, with an external solar panel and charge controller supporting the power system.'), block('READING THE SIGNAL', 'Fewer detections do not automatically mean fewer birds. Weather, season, time of day and recording quality can change what a microphone hears. Local conditions and field knowledge give a change its meaning.')],
    [block('INTENDED IMPACT', 'Notice a sustained change earlier. Give conservation teams a clearer question to investigate. Build a species record between field visits, keeping ecological interpretation and decisions with practitioners.'), block('THE TEAM', 'Canopy is the team behind Veridian: five students across France, India, Dubai and the United States. We are building the project together for the Conrad Challenge, connected across different home bases and time zones.')],
], colWidths=[257.6,257.6])
content.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(0,-1),0),('RIGHTPADDING',(0,0),(0,-1),20),('LEFTPADDING',(1,0),(1,-1),20),('RIGHTPADDING',(1,0),(1,-1),0),('TOPPADDING',(0,0),(-1,-1),6),('BOTTOMPADDING',(0,0),(-1,-1),8),('LINEBEFORE',(1,0),(1,-1),.5,LINE)]))
story += [content, Spacer(1, 12), p('Design principle: listen consistently, compare carefully and keep decisions with the people protecting the forest.', 'note')]
DEST.parent.mkdir(parents=True, exist_ok=True)
doc = SimpleDocTemplate(str(DEST), pagesize=A4, rightMargin=40, leftMargin=40, topMargin=115, bottomMargin=68, title='Veridian | Project Overview', author='Canopy', subject='AI sensors, birdsong and earlier signs of threatened-species decline')
doc.build(story, onFirstPage=page_frame, onLaterPages=page_frame)
print(DEST)
