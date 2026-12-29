"""Contact sheet for one order: 16:9 at 8 moments, 9:16 at 4 (at every moment when there is no square film), square at 3, the 5 stills, the teaser start, the PDF.
A film look v2 order (overlay.json has "film") is sampled in the middle of its moments, so every text is on the sheet.
A public sample (overlay.json says so) gets no PDF on its contact sheet: the sheet is private (address, parcel key).
usage: python3 contact.py <orderDir>"""
import json, os, subprocess, sys, tempfile
from PIL import Image
D = sys.argv[1]; tmp = tempfile.mkdtemp()
def grab(name, t, size):
    p = os.path.join(tmp, f'{name}_{t}.png')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', str(t), '-i', os.path.join(D, name), '-frames:v', '1', '-vf', f'scale={size[0]}:{size[1]}', p])
    return Image.open(p)
T16, T9, TSQ = (3, 9, 15, 22, 28, 34, 39, 44), (9, 18, 30, 42), (12, 25, 42)
ovp = os.path.join(D, 'overlay.json')
PUBLIC = False
if os.path.exists(ovp):
    ov = json.load(open(ovp))
    PUBLIC = bool(ov.get('public_sample'))
    if ov.get('film'):
        mid = [round((m['full0'] + m['full1']) / 2, 2) for m in [ov['title']] + ov['cards'] + [ov['summary']]]
        cr = ov['film']['credits']
        mid.append(round((cr['t0'] + cr['t1']) / 2, 2))
        T16 = mid[:12]
        T9 = [mid[i] for i in sorted({0, len(mid) // 3, 2 * len(mid) // 3, len(mid) - 2})]
        TSQ = [mid[1], mid[len(mid) // 2], mid[-1]]
W = 1920; rows = []
for i in range(0, len(T16), 4):
    rows.append([grab('flyover_16x9.mp4', t, (480, 270)) for t in T16[i:i + 4]])
has = lambda n: os.path.exists(os.path.join(D, n))
if has('flyover_square.mp4') or not os.path.exists(ovp):
    rows.append([grab('flyover_9x16.mp4', t, (216, 384)) for t in T9] + [grab('flyover_square.mp4', t, (300, 300)) for t in TSQ] + [grab('teaser_9x16.mp4', 0.5, (216, 384))])
else:                                   # wide and tall only (--only land,port): every moment in the tall film too
    for i in range(0, len(T16), 8):
        rows.append([grab('flyover_9x16.mp4', t, (236, 420)) for t in T16[i:i + 8]])
st = [Image.open(os.path.join(D, 'stills', f'still_{i}.jpg')).resize((384, 216)) for i in range(1, 6)]
rows.append(st)
pdfp = os.path.join(tmp, 'pdf')
if PUBLIC:
    pdf = Image.new('RGB', (1, 1), (20, 20, 24))
else:
    subprocess.run(['pdftoppm', '-r', '50', '-png', '-f', '1', '-l', '1', os.path.join(D, 'property_sheet.pdf'), pdfp])
    pdf = Image.open(pdfp + '-1.png')
H = sum(max(i.size[1] for i in r) for r in rows) + 10 * len(rows)
sheet = Image.new('RGB', (max(W + pdf.size[0] + 20, max(sum(i.size[0] + 4 for i in r) for r in rows)), max(H, pdf.size[1])), (20, 20, 24))
y = 0
for r in rows:
    x = 0
    for im in r:
        sheet.paste(im, (x, y)); x += im.size[0] + 4
    y += max(i.size[1] for i in r) + 10
sheet.paste(pdf, (W + 20, 0))
sheet.save(os.path.join(D, 'contact_sheet.jpg'), quality=82)
subprocess.run(['rm', '-rf', tmp])
print('contact sheet', os.path.join(D, 'contact_sheet.jpg'))
