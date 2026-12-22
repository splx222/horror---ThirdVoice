import sys
from PIL import Image, ImageDraw
out, names = sys.argv[1], sys.argv[2:]
ims = [Image.open(f'shots/look-{n}.png').resize((480, 270)) for n in names]
cols = 4; rows = (len(ims) + cols - 1) // cols
M = Image.new('RGB', (cols * 480, rows * 270))
for i, (im, n) in enumerate(zip(ims, names)):
    M.paste(im, ((i % cols) * 480, (i // cols) * 270)); ImageDraw.Draw(M).text(((i % cols) * 480 + 6, (i // cols) * 270 + 4), n, fill=(255, 255, 0))
M.save(out)
