# Shrinks the textures inside a .glb to game size (PSX style): 256 px for most maps, 512 px for skin and eyes.
# Usage: python tools/shrink-glb.py <in.glb> <out.glb>   (needs Pillow: pip install pillow)
import io, json, struct, sys
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
data = open(src, 'rb').read()
jl = struct.unpack_from('<I', data, 12)[0]
j = json.loads(data[20:20 + jl])
bin_off = 20 + jl + 8
binary = data[bin_off:bin_off + struct.unpack_from('<I', data, 20 + jl)[0]]

# which images belong to face/eye materials (keep them sharper)
big = set()
for m in j.get('materials', []):
    name = m.get('name', '')
    if name in ('Mat_Skin_Face', 'Mat_Eye'):
        for tex in (m.get('pbrMetallicRoughness', {}).get('baseColorTexture'),):
            if tex: big.add(j['textures'][tex['index']]['source'])

views = j['bufferViews']
chunks, new_views, pos = [], [], 0
for i, v in enumerate(views):
    off = v.get('byteOffset', 0); raw = binary[off:off + v['byteLength']]
    img_index = next((k for k, im in enumerate(j.get('images', [])) if im.get('bufferView') == i), None)
    if img_index is not None:
        im = Image.open(io.BytesIO(raw)).convert('RGBA')
        side = 512 if img_index in big else 256
        if max(im.size) > side:
            s = side / max(im.size); im = im.resize((max(1, round(im.size[0] * s)), max(1, round(im.size[1] * s))), Image.LANCZOS)
        buf = io.BytesIO(); im.save(buf, 'PNG', optimize=True); raw = buf.getvalue()
    pad = (-pos) % 4
    if pad: chunks.append(b'\0' * pad); pos += pad
    nv = dict(v); nv['buffer'] = 0; nv['byteOffset'] = pos; nv['byteLength'] = len(raw); new_views.append(nv)
    chunks.append(raw); pos += len(raw)
j['bufferViews'] = new_views
j['buffers'] = [{'byteLength': pos}]
blob = b''.join(chunks)
jb = json.dumps(j, separators=(',', ':')).encode('utf-8'); jb += b' ' * ((-len(jb)) % 4)
blob += b'\0' * ((-len(blob)) % 4)
out = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(jb) + 8 + len(blob)) + struct.pack('<II', len(jb), 0x4E4F534A) + jb + struct.pack('<II', len(blob), 0x004E4942) + blob
open(dst, 'wb').write(out)
print('written', dst, len(out) // 1024, 'KB (was', len(data) // 1024, 'KB)')
