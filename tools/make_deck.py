# -*- coding: utf-8 -*-
"""TEDx баяндамасына арналған слайдтар (12 слайд, 16:9). Суреттер — платформаның өз 3D кадрлары.
Іске қосу: python3 tools/make_deck.py <кадрлар_қалтасы>   [--only N  (тексеру үшін бір слайд)]"""
import os, sys, io
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
sys.path.insert(0, os.path.dirname(__file__))
from make_docs import SPEECH, TITLE_KK, URL, OUT

SHOTS = sys.argv[1] if len(sys.argv) > 1 else '.'
ONLY = int(sys.argv[sys.argv.index('--only') + 1]) if '--only' in sys.argv else None
ASSETS = os.path.join(os.path.dirname(__file__), '..', 'assets')

TEAL, TEAL_D, GOLD, GOLD_L, NAVY, WHITE, INK, MUTED, TEAL_L = '0D7A78', '075452', 'D6A43A', 'FFE7A6', '1D2A57', 'FFFFFF', '22303F', '5B6B78', 'E3F2F1'
DIR = [('Коммуникативтік', 'E0473C'), ('Танымдық', 'E8902A'), ('Шығармашылық', '2F8FD6'), ('Физикалық', '4CAF50'), ('Әлеуметтік-эмоционалдық', 'E84A8A')]
HEAD, BODY = 'Cambria', 'Calibri'
rgb = lambda h: RGBColor.from_string(h)

prs = Presentation(); prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
BLANK = prs.slide_layouts[6]
SW, SH = 13.333, 7.5


def shot(n): return os.path.join(SHOTS, n + '.png')


def box(s, x, y, w, h, fill=None, line=None, shape=MSO_SHAPE.RECTANGLE, radius=None, name=None):
    sp = s.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    if fill: sp.fill.solid(); sp.fill.fore_color.rgb = rgb(fill)
    else: sp.fill.background()
    if line: sp.line.color.rgb = rgb(line); sp.line.width = Pt(1.5)
    else: sp.line.fill.background()
    if radius is not None and shape == MSO_SHAPE.ROUNDED_RECTANGLE: sp.adjustments[0] = radius
    sp.shadow.inherit = False
    if name: sp.name = name
    return sp


def text(s, x, y, w, h, t, size=16, color=INK, bold=False, font=BODY, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, italic=False, spacing=None):
    tb = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h)); tf = tb.text_frame; tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0; tf.vertical_anchor = anchor
    lines = t if isinstance(t, list) else [t]
    for i, ln in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph(); p.alignment = align
        if spacing: p.space_after = Pt(spacing)
        r = p.add_run(); r.text = ln; f = r.font; f.size = Pt(size); f.bold = bold; f.italic = italic; f.name = font; f.color.rgb = rgb(color)
    return tb


def pic(s, path, x, y, w=None, h=None, crop=None):
    p = s.shapes.add_picture(path, Inches(x), Inches(y), Inches(w) if w else None, Inches(h) if h else None)
    if crop: p.crop_left, p.crop_top, p.crop_right, p.crop_bottom = crop
    return p


def title(s, t, sub=None, dark=False):
    text(s, 0.7, 0.45, 11.9, 0.9, t, 34, WHITE if dark else NAVY, True, HEAD)
    if sub: text(s, 0.7, 1.25, 11.9, 0.5, sub, 16, GOLD_L if dark else MUTED)


def circle_num(s, x, y, d, label, fill, size=20, color=WHITE):
    c = box(s, x, y, d, d, fill, shape=MSO_SHAPE.OVAL)
    tf = c.text_frame; tf.margin_left = tf.margin_right = 0; p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER; tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    r = p.add_run(); r.text = label; r.font.size = Pt(size); r.font.bold = True; r.font.color.rgb = rgb(color); r.font.name = BODY
    return c


def card(s, x, y, w, h, head, body, accent=TEAL, num=None, fill='F4F8F8'):
    box(s, x, y, w, h, fill, shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.08)
    ty = y + 0.3
    if num is not None: circle_num(s, x + 0.3, y + 0.3, 0.62, num, accent, 18); ty = y + 1.1
    text(s, x + 0.3, ty, w - 0.6, 0.85, head, 19, NAVY, True, HEAD, anchor=MSO_ANCHOR.TOP)
    text(s, x + 0.3, ty + 0.95, w - 0.6, h - (ty - y) - 1.05, body, 15, INK)


def bg(s, color):
    f = s.background.fill; f.solid(); f.fore_color.rgb = rgb(color)


slides = []
def slide(fn): slides.append(fn); return fn


# ---------------------------------------------------------------- 1
@slide
def s1(s):
    pic(s, shot('title'), 0, 0, SW, SH)
    o = box(s, 0, 0, 7.3, SH, TEAL_D); o.fill.transparency = 0  # тұтас панель
    text(s, 0.7, 0.7, 6.0, 0.4, 'TEDx · ПЕДАГОГИКАЛЫҚ ИДЕЯЛАР ФЕСТИВАЛІ', 13, GOLD_L, True)
    text(s, 0.7, 1.35, 6.0, 1.6, 'Бір ертегі —\nбес даму бағыты'.split('\n'), 40, WHITE, True, HEAD)
    text(s, 0.7, 3.25, 6.0, 1.2, '«Бауырсақтың 3D әлемі»: таныс ертегі арқылы 4–5 жастағы балаларды бес бағытта дамытатын интерактивті ойын-платформа', 17, 'D8EEEC')
    box(s, 0.7, 4.75, 2.9, 0.5, GOLD, shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.5)
    text(s, 0.7, 4.75, 2.9, 0.5, '«Шығармашыл толқын»', 15, NAVY, True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    text(s, 0.7, 6.05, 6.0, 0.4, '[Автордың аты-жөні]', 18, WHITE, True)
    text(s, 0.7, 6.5, 6.0, 0.4, '[Лауазымы · білім беру ұйымы · қала]', 14, 'BFDCDA')
    ap = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'img', 'author.png')
    if os.path.exists(ap):
        h = 5.9; w = h * 616 / 900
        glow = box(s, SW - w - 0.35, SH - h + 0.55, w + 0.1, w + 0.1, 'FFF3CF', shape=MSO_SHAPE.OVAL); glow.fill.transparency = 0.15
        s.shapes.add_picture(ap, Inches(SW - w - 0.3), Inches(SH - h), Inches(w), Inches(h))


# ---------------------------------------------------------------- 2
@slide
def s2(s):
    bg(s, WHITE)
    text(s, 0.7, 0.8, 5.2, 0.4, 'МӘСЕЛЕ', 13, TEAL, True)
    text(s, 0.7, 1.3, 5.2, 2.6, ['Ертегі аяқталды.', 'Қызығушылық та', 'аяқталды ма?'], 38, NAVY, True, HEAD)
    text(s, 0.7, 4.3, 5.0, 1.8, '«Бауырсақты түлкі жеп қойды» — балалар осы соңды естігенде мұңаяды. Ал егер ертегінің соңын олардың өздері өзгерте алса ше?', 17, MUTED, italic=True)
    for i, (h, b) in enumerate([
        ('Бес бағыт — бес бөлек сабақ', 'Сөйлеу, таным, шығармашылық, қимыл, сезім жиі бір-бірімен байланыссыз өтеді.'),
        ('Экран — енжар көрермен', 'Бала экранды ерте таниды, бірақ онда тек көреді, әрекет етпейді.'),
        ('Қазақша интерактив аз', 'Ұлттық кейіпкерлер мен құндылықтарға негізделген 3D ресурстар жетіспейді.')]):
        y = 0.9 + i * 2.05
        box(s, 6.6, y, 6.0, 1.75, 'F4F8F8', shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.08)
        circle_num(s, 6.9, y + 0.5, 0.75, str(i + 1), ['E0473C', 'E8902A', '2F8FD6'][i], 22)
        text(s, 7.95, y + 0.28, 4.4, 0.5, h, 19, NAVY, True, HEAD)
        text(s, 7.95, y + 0.78, 4.4, 0.9, b, 15, INK)


# ---------------------------------------------------------------- 3
@slide
def s3(s):
    bg(s, WHITE); title(s, 'Бір ертегі — бес даму бағыты', 'Бауырсақ түлкіден аман қалды. Енді ол үйіне қайтады — балалар оның көмекшілері')
    cx, cy = 6.67, 4.45
    box(s, cx - 1.45, cy - 1.45, 2.9, 2.9, TEAL_L, shape=MSO_SHAPE.OVAL)
    pic(s, os.path.join(ASSETS, 'video', 'baursak-poster.png'), cx - 1.15, cy - 1.25, h=2.4)
    import math
    for i, (n, c) in enumerate(DIR):
        a = -math.pi / 2 + i * 2 * math.pi / 5; R = 2.55
        x, y = cx + math.cos(a) * R * 1.55, cy + math.sin(a) * R * 0.95
        box(s, x - 1.45, y - 0.42, 2.9, 0.84, c, shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.5)
        text(s, x - 1.4, y - 0.42, 2.8, 0.84, n, 16, WHITE, True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)


# ---------------------------------------------------------------- 4
@slide
def s4(s):
    bg(s, WHITE); title(s, 'Үйге дейінгі жол: жеті аялдама', 'Әр аялдама — бір даму бағыты, бірақ бала үшін бұл бір ғана оқиға')
    pic(s, shot('s0'), 0.7, 1.95, 5.6, 3.15, crop=(0.25, 0, 0, 0))
    stops = [('0', 'Бастау', 'Көмекшілермен танысу, көңіл-күй', 'D6A43A'), ('1', 'Дыбыстар қақпасы', '42 әріп, дыбыс, буын', 'E0473C'), ('2', 'Күзгі бақ', 'Санау, салыстыру, пішін', 'E8902A'),
             ('3', 'Достық көпірі', 'Көпір, киіз үй құрастыру', '2F8FD6'), ('4', 'Сергек қадам', 'Қимылды қайталау', '4CAF50'), ('5', 'Жылы сөз', 'Сезім, эмпатия', 'E84A8A'), ('6', 'Ата мен әженің үйі', 'Рефлексия, медаль', TEAL)]
    for i, (n, h, b, c) in enumerate(stops):
        y = 1.95 + i * 0.75
        circle_num(s, 6.8, y, 0.55, n, c, 15)
        text(s, 7.55, y - 0.02, 2.6, 0.55, h, 16, NAVY, True, anchor=MSO_ANCHOR.MIDDLE)
        text(s, 10.15, y - 0.02, 2.5, 0.55, b, 14, MUTED, anchor=MSO_ANCHOR.MIDDLE)
    text(s, 0.7, 5.35, 5.6, 1.2, 'Тапсырманы орындаған сайын жол ашылады: қақпа ашылады, көпір салынады, түлкі дос болады.', 16, INK, italic=True)


# ---------------------------------------------------------------- 5
@slide
def s5(s):
    bg(s, WHITE); title(s, 'Ертегі 3D әлемге айналды', 'Кейіпкерлер қозғалады, қазақша сөйлейді, бала басып, санап, құрастырады')
    items = [('abc', 'Дыбыстар қақпасы · 42 әріп'), ('s2', 'Күзгі бақ'), ('s3', 'Достық көпірі'), ('s5', 'Жылы сөз')]
    for i, (k, cap) in enumerate(items):
        x = 0.7 + (i % 2) * 6.1; y = 1.95 + (i // 2) * 2.7
        pic(s, shot(k), x, y, 5.85, 2.3, crop=(0.25, 0.12, 0, 0.12))
        box(s, x + 0.2, y + 1.75, 2.6, 0.42, WHITE, shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.5)
        text(s, x + 0.2, y + 1.75, 2.6, 0.42, cap, 14, NAVY, True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)


# ---------------------------------------------------------------- 6
@slide
def s6(s):
    bg(s, WHITE); title(s, 'Әр аялдама: тыңда → ойла → жаса → сезін', 'Экран уақыты аз, нақты әрекет көп')
    steps = [('Тыңда', 'Кейіпкер мәселені айтады', 'E0473C'), ('Ойла', 'Балалар болжам жасайды', 'E8902A'), ('Жаса', 'Экранда және үстел басында әрекет', '2F8FD6'), ('Сезін', 'Жол ашылады, кейіпкер алғыс айтады', '4CAF50')]
    for i, (h, b, c) in enumerate(steps):
        x = 0.7 + i * 3.1
        box(s, x, 2.2, 2.75, 2.3, c, shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.1)
        text(s, x + 0.25, 2.45, 2.25, 0.6, h, 26, WHITE, True, HEAD)
        text(s, x + 0.25, 3.2, 2.25, 1.2, b, 16, WHITE)
        if i < 3:
            ar = box(s, x + 2.8, 3.15, 0.25, 0.4, NAVY, shape=MSO_SHAPE.RIGHT_ARROW)
    box(s, 0.7, 4.95, 11.95, 1.75, 'F4F8F8', shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.08)
    for j, (big, small) in enumerate([('20–25 мин', 'бір аялдаманың ұзақтығы'), ('10–12 мин', 'экран; қалғаны — қимыл, ойыншық, қағаз'), ('1 апта', 'толық маршрут: күніне 1–2 аялдама')]):
        text(s, 1.0 + j * 3.95, 5.2, 3.6, 0.6, big, 26, TEAL, True, HEAD)
        text(s, 1.0 + j * 3.95, 5.85, 3.6, 0.7, small, 15, MUTED)


# ---------------------------------------------------------------- 7
@slide
def s7(s):
    bg(s, WHITE); title(s, 'Саяхат жалғасады: «Қазақстан әлемі»', 'Бауырсақ балаларды Отанымыз бойынша ертіп жүреді')
    pic(s, shot('kz'), 0.7, 1.95, 7.2, 4.75, crop=(0.24, 0.05, 0.02, 0.05))
    rows = [('8', 'Қала мен ғажайып жер', 'Бәйтерек, апорт, Яссауи кесенесі, Байқоңыр, Бурабай, Шарын, Каспий', TEAL),
            ('6', 'Табиғат құбылысы', 'Күн, жаңбыр, қар, жел, кемпірқосақ, найзағай + жұмбақтар', '2F8FD6'),
            ('3', '«Адал азамат»', 'Қоқысты сұрыптау, адалдық пен мейірім туралы жағдаяттар', 'E84A8A')]
    for i, (n, h, b, c) in enumerate(rows):
        y = 2.0 + i * 1.6
        circle_num(s, 8.3, y, 0.85, n, c, 24)
        text(s, 9.35, y - 0.02, 3.3, 0.5, h, 18, NAVY, True, HEAD)
        text(s, 9.35, y + 0.5, 3.3, 1.0, b, 14, INK)


# ---------------------------------------------------------------- 8 (жаңа): онлайн киіз үй
@slide
def s7b(s):
    bg(s, WHITE); title(s, 'Онлайн киіз үй: бәріміз біргеміз', 'QR → тіркелу → жұлдыздар мен жүлделер → педагог панелі')
    pic(s, shot('yurt'), 0.7, 1.95, 7.2, 4.75, crop=(0.12, 0.0, 0.0, 0.05))
    rows = [('QR', 'Телефонмен кіру', 'Бала QR-ды сканерлеп, атын жазады, кейіпкерін таңдайды', TEAL),
            ('+1', 'Жұлдыз бен жүлде', 'Әр тапсырма — жұлдыз; аялдама, 42 әріп, Қазақстан — жүлде', 'E8A925'),
            ('3D', 'Бір-бірін көреді', 'Киіз үйдің төрінде апай, айналада топтағы достары', '2F8FD6'),
            ('П', 'Педагог панелі', 'Кім не орындады, бағалаулар, CSV есеп', 'E0473C')]
    for i, (n_, h, b, c) in enumerate(rows):
        y = 1.95 + i * 1.2
        circle_num(s, 8.25, y, 0.7, n_, c, 15)
        text(s, 9.15, y - 0.05, 3.6, 0.45, h, 17, NAVY, True)
        text(s, 9.15, y + 0.38, 3.6, 0.75, b, 13.5, MUTED)


# ---------------------------------------------------------------- 9
@slide
def s8(s):
    bg(s, WHITE); title(s, 'Жасанды интеллект — педагогтің көмекшісі', 'Балаға емес, педагогке көмектеседі')
    card(s, 0.7, 2.0, 5.85, 4.6, 'ЖИ маған көмектесті', '', TEAL, fill=TEAL_L)
    for i, t in enumerate(['Сценарий мен тапсырма нұсқаларын жазуға', 'Кейіпкерлерге қазақша дауыс беруге', 'Бейнені өңдеуге, 3D әлемді құруға', 'Соңғы мәтінді — педагог тексеріп бекітеді']):
        circle_num(s, 1.0, 2.95 + i * 0.85, 0.48, str(i + 1), TEAL, 14); text(s, 1.7, 2.95 + i * 0.85, 4.6, 0.5, t, 16, INK, anchor=MSO_ANCHOR.MIDDLE)
    card(s, 6.8, 2.0, 5.85, 4.6, 'Бала қауіпсіз', '', 'E0473C', fill='FDF0EE')
    for i, t in enumerate(['ЖИ-мен тікелей сөйлеспейді', 'Жарнама жоқ, интернетсіз де жұмыс істейді', 'Тек аты мен жұлдыздары сақталады', 'Шешімді әрқашан педагог қабылдайды']):
        circle_num(s, 7.1, 2.95 + i * 0.85, 0.48, '!', 'E0473C', 14); text(s, 7.8, 2.95 + i * 0.85, 4.6, 0.5, t, 16, INK, anchor=MSO_ANCHOR.MIDDLE)


# ---------------------------------------------------------------- 9
@slide
def s9(s):
    bg(s, WHITE); title(s, 'Әр балаға арналған', 'Инклюзивтілік және отбасымен бірге')
    cs = [('Сөйлеуі кешеуілдеген бала', 'Тапсырманы қайта тыңдайды, суретпен жауап береді. Қате жауапқа жаза жоқ.', 'E0473C'),
          ('Қимылы шектеулі бала', 'Қимыл жаттығуларын отырып орындайды: саусақ, қол, бас қимылдары.', '4CAF50'),
          ('Отбасы', 'Сілтеме арқылы үйде 3D кітапты бірге оқиды, Қазақстанды бірге саяхаттайды.', '2F8FD6')]
    for i, (h, b, c) in enumerate(cs):
        card(s, 0.7 + i * 4.1, 2.0, 3.75, 3.4, h, b, c, num=str(i + 1))
    box(s, 0.7, 5.75, 11.95, 1.0, NAVY, shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.2)
    text(s, 1.0, 5.75, 11.4, 1.0, 'Қарқынды бала емес, педагог анықтайды: тапсырманы қайталау немесе келесісіне өту — педагогтің шешімі.', 17, WHITE, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)


# ---------------------------------------------------------------- 10
@slide
def s10(s):
    bg(s, WHITE); title(s, 'Нәтижені қалай көреміз', 'Тестпен емес — бақылаумен: маршрутқа дейін және кейін')
    lv = [('Ж', 'Жоғары', 'Өз бетінше орындайды', '4CAF50'), ('О', 'Орта', 'Ересектің көмегімен', 'E8902A'), ('Б', 'Бастапқы', 'Тырысады, көмек керек', 'E0473C')]
    for i, (l, h, b, c) in enumerate(lv):
        y = 2.05 + i * 1.25
        circle_num(s, 0.7, y, 0.9, l, c, 26); text(s, 1.85, y + 0.02, 4.2, 0.45, h, 19, NAVY, True, HEAD); text(s, 1.85, y + 0.48, 4.2, 0.45, b, 15, MUTED)
    text(s, 0.7, 5.95, 5.4, 0.8, '+ ата-ана сауалнамасы (3 сұрақ) және әріптестер пікірі', 15, INK, italic=True)
    box(s, 6.6, 2.0, 6.05, 4.75, TEAL, shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.06)
    text(s, 7.0, 2.35, 5.3, 0.5, 'ЕҢ МАҢЫЗДЫ КӨРСЕТКІШ', 13, GOLD_L, True)
    text(s, 7.0, 2.95, 5.3, 2.0, '«Мен көмектесе аламын!»', 36, WHITE, True, HEAD)
    text(s, 7.0, 4.75, 5.3, 1.8, 'Бес бағыттағы дағдылар бір сюжет аясында дамиды, ал бала өз әрекетінің нәтижесін көріп, өзіне сенеді.', 16, 'D8EEEC')


# ---------------------------------------------------------------- 11
@slide
def s11(s):
    bg(s, WHITE); title(s, 'Кез келген балабақшаға — тегін', 'Сілтемені ашсаңыз жеткілікті: орнату керек емес, интернетсіз де жұмыс істейді')
    import qrcode
    from PIL import ImageOps
    for k, (u, cap, col) in enumerate([(URL + '?join=1&room=ERTEGI', 'Балалар кіруі', '1D2A57'), (URL + '?rate=1', 'Бағалау · Оценка', '7A1630')]):
        img = qrcode.make(u, border=1).convert('L')
        img = ImageOps.colorize(img, '#' + col, '#ffffff'); bio = io.BytesIO(); img.save(bio, 'PNG'); bio.seek(0)
        s.shapes.add_picture(bio, Inches(0.7 + k * 2.75), Inches(2.05), Inches(2.45), Inches(2.45))
        text(s, 0.7 + k * 2.75, 4.55, 2.45, 0.45, cap, 15, col, True, align=PP_ALIGN.CENTER)
    text(s, 0.7, 5.15, 5.3, 0.5, URL, 14, TEAL, True)
    text(s, 0.7, 5.6, 5.3, 1.0, 'Ашық код: кез келген педагог өз нұсқасын жасай алады.', 15, INK)
    box(s, 8.2, 2.05, 4.45, 4.7, 'F4F8F8', shape=MSO_SHAPE.ROUNDED_RECTANGLE, radius=0.06)
    text(s, 8.5, 2.3, 3.9, 0.5, 'Модель басқа ертегіге де', 19, NAVY, True, HEAD)
    for i, t in enumerate(['«Қолғап»', '«Құмырсқа мен көгершін»', '«Мақта қыз бен мысық»']):
        circle_num(s, 8.5, 3.05 + i * 0.8, 0.5, str(i + 1), DIR[i][1], 14); text(s, 9.2, 3.05 + i * 0.8, 3.2, 0.5, t, 16, INK, anchor=MSO_ANCHOR.MIDDLE)
    text(s, 8.5, 5.55, 3.9, 1.0, 'Сюжет → аялдамалар → әр аялдамаға бір бағыт', 14, MUTED, italic=True)


# ---------------------------------------------------------------- 12
@slide
def s12(s):
    pic(s, shot('s6'), 0, 0, SW, SH)
    box(s, 0, 4.3, SW, 3.2, TEAL_D)
    text(s, 0.7, 4.65, 11.9, 1.0, 'Ертегінің соңын өзгертуге болады', 36, WHITE, True, HEAD)
    text(s, 0.7, 5.55, 11.9, 0.9, 'Бауырсақты түлкі жеген жоқ — оған балалар көмектесті. Ертегі аяқталады, ал баланың өзіне деген сенімі қалады.', 18, 'D8EEEC')
    text(s, 0.7, 6.65, 11.9, 0.5, 'Назарларыңызға рақмет!', 18, GOLD_L, True)


for i, fn in enumerate(slides, 1):
    if ONLY and i != ONLY: continue
    s = prs.slides.add_slide(BLANK); fn(s)
    s.notes_slide.notes_text_frame.text = SPEECH[i - 1][1]

name = f'_check_{ONLY}.pptx' if ONLY else '06_TEDx_слайдтар.pptx'
path = os.path.join(SHOTS if ONLY else OUT, name)
prs.save(path); print(path)
