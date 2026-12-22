# rigged GLB for the game / the review viewer: export.py -- name maxtex
import sys,os,json,struct; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from char import *
a=sys.argv[sys.argv.index('--')+1:]; name=a[0]; MX=int(a[1]) if len(a)>1 else 1024; out=os.path.join(HERE,'glb'); tmp=os.path.join(HERE,'tmp',name); os.makedirs(out,exist_ok=True); os.makedirs(tmp,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE,'blend',name+'.blend')); obs=[o for o in bpy.data.objects if o.type=='MESH']; rig=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
if name in('scientist','guard','director'):
    for o in [o for o in obs if o.name.endswith('_teeth')]: bpy.data.objects.remove(o)
def thin(o,step=2):  # hair cards: keep every second ring of vertices
    me=o.data; n=len(me.vertices); v=get_co(o); comp=parts_of(o,n); st=np.nonzero(np.r_[True,comp[1:]!=comp[:-1]])[0]; en=np.r_[st[1:],n]; nl=len(me.loops); uv=np.empty(nl*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); lv=np.empty(nl,np.int32); me.loops.foreach_get('vertex_index',lv); nn=np.empty(nl*3,np.float32); me.corner_normals.foreach_get('vector',nn); vu=np.zeros((n,2)); vu[lv]=uv; vn=np.zeros((n,3)); vn[lv]=nn.reshape(-1,3); V=[];F=[];U=[];N=[]
    for s,e in zip(st,en):
        r=(e-s)//3; ks=list(range(0,r,step)); ks=ks if ks[-1]==r-1 else ks+[r-1]; o0=len(V)
        for k in ks:
            for j in range(3): V.append(v[s+k*3+j]); U.append(vu[s+k*3+j]); N.append(vn[s+k*3+j])
        for i in range(len(ks)-1):
            for j in(0,1): q=o0+i*3+j; F.append((q,q+1,q+4,q+3))
    m=mesh(o.name+'_g',V,F,np.array(U),F,me.materials[0]); m.data.normals_split_custom_set_from_vertices([tuple(x) for x in N]); g=m.vertex_groups.new(name='head'); g.add(list(range(len(V))),1.0,'REPLACE'); mo=m.modifiers.new('rig','ARMATURE'); mo.object=rig; m.parent=rig; nm=o.name; bpy.data.objects.remove(o); m.name=nm; return m
for o in list(bpy.data.objects):
    if o.type=='MESH' and o.name.endswith('_hair') and 0: thin(o,2)
for im in list(bpy.data.images):
    if not im.users or im.size[0]==0: continue
    nrm=im.colorspace_settings.name=='Non-Color'; mx=MX if any(q in im.name for q in('skin','hair','jacket','coat','cloth','uniform','rag','jeans','fab')) else MX//2
    if nrm: mx=min(mx,MX//2 if 'fab' not in im.name else MX)
    w,h=im.size
    if max(w,h)>mx: im.scale(max(1,int(w*mx/max(w,h))),max(1,int(h*mx/max(w,h))))
    px=np.empty(im.size[0]*im.size[1]*4,np.float32); im.pixels.foreach_get(px); al=px[3::4].min()<.98
    im.file_format='PNG' if al else 'JPEG'; p=os.path.join(tmp,os.path.splitext(im.name)[0]+('.png' if al else '.jpg')); im.filepath_raw=p; s=bpy.context.scene; im.save(quality=90) if not al else im.save()
    im.source='FILE'; im.filepath=p; im.reload()
[o.select_set(o.type in('MESH','ARMATURE')) for o in bpy.data.objects]; p=os.path.join(out,name+'.glb')
for m in bpy.data.materials: m.name=m.name
bpy.ops.export_scene.gltf(filepath=p,use_selection=True,export_format='GLB',export_yup=True,export_apply=False,export_skins=True,export_morph=True,export_morph_normal=False,export_animations=False,export_image_format='AUTO',export_cameras=False,export_lights=False,export_extras=False,export_def_bones=False)
# alpha: cut-out for hair, lashes, brows, rags and eyes; blend only for lenses and tears
b=open(p,'rb').read(); n0=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n0]); rest=b[20+n0:]
for m in j['materials']:
    if m.get('alphaMode')=='BLEND' and not any(q in m['name'] for q in('lens','tears','brow','lash')): m['alphaMode']='MASK'; m['alphaCutoff']=.5 if 'eye' in m['name'] else .36
js=json.dumps(j,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); open(p,'wb').write(struct.pack('<III',0x46546C67,2,12+8+len(js)+len(rest))+struct.pack('<II',len(js),0x4E4F534A)+js+rest)
tris=sum(j['accessors'][q['indices']]['count']//3 for m in j['meshes'] for q in m['primitives']); print('GLB',name,'MB',round(os.path.getsize(p)/1e6,2),'tris',tris,'bones',len(j['skins'][0]['joints']),'mats',len(j['materials']),'morphs',{m['name']:m.get('extras',{}).get('targetNames') for m in j['meshes'] if m.get('extras')})
