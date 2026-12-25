"""Contact sheet for one order: 16:9 at 6 moments, 9:16 at 4, square at 3, the 5 stills, the teaser start, the PDF.
usage: python3 contact.py <orderDir>"""
import os, subprocess, sys, tempfile
from PIL import Image, ImageDraw
D = sys.argv[1]; tmp = tempfile.mkdtemp()
def grab(name, t, size):
    p = os.path.join(tmp, f'{name}_{t}.png')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', str(t), '-i', os.path.join(D, name), '-frames:v', '1', '-vf', f'scale={size[0]}:{size[1]}', p])
    return Image.open(p)
W = 1920; rows = []
rows.append([grab('flyover_16x9.mp4', t, (480, 270)) for t in (3, 9, 15, 22)])
rows.append([grab('flyover_16x9.mp4', t, (480, 270)) for t in (28, 34, 39, 44)])
rows.append([grab('flyover_9x16.mp4', t, (216, 384)) for t in (9, 18, 30, 42)] + [grab('flyover_square.mp4', t, (300, 300)) for t in (12, 25, 42)] + [grab('teaser_9x16.mp4', 0.5, (216, 384))])
st = [Image.open(os.path.join(D, 'stills', f'still_{i}.jpg')).resize((384, 216)) for i in range(1, 6)]
rows.append(st)
pdfp = os.path.join(tmp, 'pdf')
subprocess.run(['pdftoppm', '-r', '50', '-png', '-f', '1', '-l', '1', os.path.join(D, 'property_sheet.pdf'), pdfp])
pdf = Image.open(pdfp + '-1.png')
H = sum(max(i.size[1] for i in r) for r in rows) + 10 * len(rows)
sheet = Image.new('RGB', (W + pdf.size[0] + 20, max(H, pdf.size[1])), (20, 20, 24))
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
