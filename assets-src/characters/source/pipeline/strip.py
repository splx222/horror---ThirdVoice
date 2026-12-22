import sys
from PIL import Image
H=int(sys.argv[2]); a=[Image.open(f).convert('RGB') for f in sys.argv[3:]]; a=[i.resize((round(i.width*H/i.height),H)) for i in a]; o=Image.new('RGB',(sum(i.width for i in a),H)); x=0
for i in a: o.paste(i,(x,0)); x+=i.width
o.save(sys.argv[1])
