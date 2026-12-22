# Character generator core: anatomical base (MakeHuman hm08, CC0) + targets + fitted parts + skeleton. Runs inside Blender.
import bpy, os, sys, gzip, json, math, re, itertools
import numpy as np
from mathutils import Vector, Matrix, Euler
HERE=os.path.dirname(os.path.abspath(__file__)); DL=os.path.join(HERE,'..','dl')
D=os.path.join(DL,'mpfb2/x/mpfb2-master/src/mpfb/data')
SYS=os.path.join(DL,'sysassets/x')
def pack(p,*a): return os.path.join(DL,p,'x',*a)

# ---------------- base mesh ----------------
class Obj:
    def __init__(s,path):
        s.v=[]; s.vt=[]; s.f=[]; s.ft=[]; s.g=[]; g=''
        for l in open(path,encoding='utf-8',errors='replace'):
            t=l.split()
            if not t: continue
            if t[0]=='v': s.v.append([float(x) for x in t[1:4]])
            elif t[0]=='vt': s.vt.append([float(x) for x in t[1:3]])
            elif t[0]=='g': g=' '.join(t[1:])
            elif t[0]=='f':
                a=[x.split('/') for x in t[1:]]; s.f.append([int(x[0])-1 for x in a]); s.ft.append([int(x[1])-1 if len(x)>1 and x[1] else 0 for x in a]); s.g.append(g)
        s.v=np.array(s.v,float); s.vt=np.array(s.vt,float) if s.vt else np.zeros((1,2)); s.g=np.array(s.g)
_base=None
def base():
    global _base
    if _base is None: _base=Obj(os.path.join(D,'3dobjs/base.obj'))
    return _base
_tc={}
def target(path):
    if path in _tc: return _tc[path]
    p=path if os.path.exists(path) else path+'.gz'; op=gzip.open if p.endswith('.gz') else open; i=[];d=[]
    with op(p,'rt',encoding='utf-8',errors='replace') as fh:
        for l in fh:
            t=l.split()
            if len(t)>=4 and t[0][0]!='#':
                i.append(int(t[0])); d.append([float(x) for x in t[1:4]])
    r=(np.array(i,int),np.array(d,float).reshape(-1,3)); _tc[path]=r; return r
MACRO=json.load(open(os.path.join(D,'targets/macrodetails/macro.json')))['macrotargets']
def parts(name,val):
    for p in MACRO[name]['parts']:
        if p['lowest']<=val<=p['highest']:
            lo,hi=max(p['lowest'],0),min(p['highest'],1); lo=0 if p['lowest']<0 else p['lowest']; hi=1 if p['highest']>1 else p['highest']
            k=(val-lo)/(hi-lo); return {p['low']:1-k,p['high']:k}
    return {'':1}
def macro_targets(m):
    race=m.get('race',{'caucasian':1.0}); g=parts('gender',m['gender']); a=parts('age',m['age']); mu=parts('muscle',m['muscle']); w=parts('weight',m['weight'])
    out=[]; T=os.path.join(D,'targets')
    for (r,rk),(gn,gk),(an,ak) in itertools.product(race.items(),g.items(),a.items()):
        if rk*gk*ak>1e-3: out.append((f'{T}/macrodetails/{r}-{gn}-{an}.target',rk*gk*ak))
    for (gn,gk),(an,ak),(mn,mk),(wn,wk) in itertools.product(g.items(),a.items(),mu.items(),w.items()):
        k=gk*ak*mk*wk
        if k<1e-3: continue
        out.append((f'{T}/macrodetails/universal-{gn}-{an}-{mn}-{wn}.target',k))
        for key,sub in (('proportions','proportions'),('height','height')):
            for pn,pk in parts(key,m.get(key,0.5)).items():
                if pn and pk*k>1e-3: out.append((f'{T}/macrodetails/{sub}/{gn}-{an}-{mn}-{wn}-{pn}.target',pk*k))
        for (cn,ck),(fn,fk) in itertools.product(parts('cupsize',m.get('cupsize',.5)).items(),parts('firmness',m.get('firmness',.5)).items()):
            if gn=='female' and ck*fk*k>1e-3: out.append((f'{T}/breast/{gn}-{an}-{mn}-{wn}-{cn}-{fn}.target',ck*fk*k))
    return out
def find_target(n):
    if os.path.isabs(n): return n
    T=os.path.join(D,'targets')
    for sub in ('',)+tuple(os.listdir(T)):
        for e in ('.target.gz','.target'):
            p=os.path.join(T,sub,n+e)
            if os.path.exists(p): return p
    p=os.path.join(T,'expression/units/caucasian',n+'.target.gz')
    if os.path.exists(p): return p
    for pk in ('hands01','cheek01','ears01','nose01','faceunits01'):
        for r,_,fs in os.walk(os.path.join(DL,pk,'x')):
            for f in fs:
                if f in (n+'.target',n+'.target.gz'): return os.path.join(r,f)
    raise KeyError(n)
class Human:
    def __init__(s,macro,details={},sculpt=None):
        b=base(); s.v=b.v.copy(); s.macro=macro
        for p,k in macro_targets(macro):
            if not (os.path.exists(p) or os.path.exists(p+'.gz')): continue
            i,d=target(p); s.v[i]+=d*k
        s.apply(details)
        if sculpt: s.v=sculpt(s)
    def apply(s,details):
        for n,k in details.items():
            names=[n]
            if n.startswith('*'): names=['l'+n[1:],'r'+n[1:]]
            elif '*' in n: names=[n.replace('*','left'),n.replace('*','right')]
            for q in names:
                # name with sign: 'nose-scale-horiz' k<0 -> decr
                try: p=find_target(q)
                except KeyError:
                    for neg,pos in (('decr','incr'),('down','up'),('in','out'),('backward','forward'),('concave','convex'),('compress','uncompress')):
                        try: p=find_target(f'{q}-{pos if k>0 else neg}'); break
                        except KeyError: p=None
                    if p is None: raise
                    i,d=target(p); s.v[i]+=d*abs(k); continue
                i,d=target(p); s.v[i]+=d*k
    def delta(s,units):  # expression offsets (nv,3)
        o=np.zeros_like(s.v)
        for n,k in units.items():
            for q in ([n] if '*' not in n else [n.replace('*','left'),n.replace('*','right')]):
                i,d=target(find_target(q)); o[i]+=d*k
        return o
def conv(v): v=np.asarray(v); return np.stack([v[:,0],-v[:,2],v[:,1]],1)*0.1   # MakeHuman (Y up, dm) -> Blender (Z up, m)

# ---------------- mhclo fitting ----------------
class Clo:
    def __init__(s,path):
        s.dir=os.path.dirname(path); s.tri=[];s.w=[];s.off=[]; s.scale={}; s.dele=[]; mode=None; s.mat=None
        for l in open(path,encoding='utf-8',errors='replace'):
            t=l.split()
            if not t or t[0].startswith('#'): continue
            if t[0]=='obj_file': s.obj=Obj(os.path.join(s.dir,t[1]))
            elif t[0] in('x_scale','y_scale','z_scale'): s.scale[t[0][0]]=(int(t[1]),int(t[2]),float(t[3]))
            elif t[0]=='material': s.mat=os.path.join(s.dir,t[1])
            elif t[0]=='verts': mode='v'
            elif t[0]=='delete_verts': mode='d'
            elif mode=='v' and re.match(r'^-?\d',t[0]):
                if len(t)==1: s.tri.append([int(t[0])]*3); s.w.append([1,0,0]); s.off.append([0,0,0])
                else: s.tri.append([int(x) for x in t[:3]]); s.w.append([float(x) for x in t[3:6]]); s.off.append([float(x) for x in t[6:9]] if len(t)>=9 else [0,0,0])
            elif mode=='d' and re.match(r'^\d',t[0]):
                k=0
                while k<len(t):
                    if k+2<len(t) and t[k+1]=='-': s.dele+=range(int(t[k]),int(t[k+2])+1); k+=3
                    else: s.dele.append(int(t[k])); k+=1
            elif mode=='d' and not re.match(r'^-?\d',t[0]): mode=None
        s.tri=np.array(s.tri); s.w=np.array(s.w,float); s.off=np.array(s.off,float)
    def tex(s,key='diffuseTexture'):
        if not s.mat or not os.path.exists(s.mat): return None
        for l in open(s.mat,encoding='utf-8',errors='replace'):
            t=l.split(None,1)
            if t and t[0]==key:
                p=os.path.join(os.path.dirname(s.mat),t[1].strip()); return p if os.path.exists(p) else None
    def fit(s,v):
        sc=np.ones(3)
        for k,(a,b,den) in s.scale.items(): ax='xyz'.index(k); sc[ax]=abs(v[a][ax]-v[b][ax])/den
        return (v[s.tri]*s.w[:,:,None]).sum(1)+s.off*sc
def clo(path):
    if os.path.isdir(path): path=[os.path.join(path,f) for f in os.listdir(path) if f.endswith('.mhclo')][0]
    return Clo(path)

# ---------------- skeleton ----------------
RIG=json.load(open(os.path.join(D,'rigs/standard/rig.default.json'))); RIG=RIG.get('bones',RIG)
WTS=json.load(open(os.path.join(D,'rigs/standard/weights.default.json')))['weights']
def joint(v,spec):
    b=base(); st=spec.get('strategy')
    if st=='CUBE':
        n=spec['cube_name']; ids=np.unique([i for f,g in zip(b.f,b.g) if g==n for i in f]) if n not in joint.c else joint.c[n]; joint.c[n]=ids; return v[ids].mean(0)
    if st=='VERTEX': return v[spec['vertex_index']]
    if st=='MEAN': return v[spec['vertex_indices']].mean(0)
    raise ValueError(st)
joint.c={}
# game skeleton: the face, finger and toe helpers are merged into fewer bones
KEEP=['root','spine05','spine03','spine02','spine01','neck01','neck03','head','jaw']+[b+s for s in('.L','.R') for b in('clavicle','upperarm01','lowerarm01','wrist','upperleg01','lowerleg01','foot','toe1-1','eye',*[f'finger{i}-{j}' for i in range(1,6) for j in(1,2,3)])]
def keep_of(b):
    while b not in KEEP: b=RIG[b]['parent']
    return b
def weights(nv):  # dict bone -> dense weight array (nv)
    out={}
    for b,l in WTS.items():
        if b not in RIG or not l: continue
        k=keep_of(b); a=out.setdefault(k,np.zeros(nv)); l=np.array(l); a[l[:,0].astype(int)]+=l[:,1]
    tot=sum(out.values()); tot[tot==0]=1
    return {k:a/tot for k,a in out.items()}
def make_rig(v,name,extra=None):
    arm=bpy.data.armatures.new(name); ob=bpy.data.objects.new(name,arm); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active=ob
    bpy.ops.object.mode_set(mode='EDIT'); eb={}
    for b in KEEP:
        r=RIG[b]; h=conv(joint(v,r['head'])[None])[0]
        # tail: the next kept bone in the chain when it continues this one, else the rig's own tail
        t=conv(joint(v,r['tail'])[None])[0]
        nxt={'spine05':'spine03','spine03':'spine02','spine02':'spine01','spine01':'neck01','neck01':'neck03','neck03':'head'}.get(b)
        if b.startswith('upperarm01'): nxt='lowerarm01'+b[-2:]
        elif b.startswith('lowerarm01'): nxt='wrist'+b[-2:]
        elif b.startswith('upperleg01'): nxt='lowerleg01'+b[-2:]
        elif b.startswith('lowerleg01'): nxt='foot'+b[-2:]
        elif b.startswith('clavicle'): nxt='upperarm01'+b[-2:]
        if nxt: t=conv(joint(v,RIG[nxt]['head'])[None])[0]
        e=arm.edit_bones.new(b); e.head=h; e.tail=t if np.linalg.norm(t-h)>1e-4 else h+np.array([0,0,.02]); e.roll=r['roll']; eb[b]=e
    for b in KEEP:
        p=RIG[b]['parent']
        if p: eb[b].parent=eb[keep_of(p)]
    if extra: extra(arm,eb)
    bpy.ops.object.mode_set(mode='OBJECT'); return ob

# ---------------- mesh building ----------------
def mesh(name,v,f,uv=None,ft=None,mat=None,smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(x) for x in v],[],[tuple(x) for x in f]); 
    if uv is not None:
        l=me.uv_layers.new(name='UVMap'); flat=np.array([uv[i] for t in ft for i in t]).ravel(); l.data.foreach_set('uv',flat)
    if smooth: me.shade_smooth()
    if mat: me.materials.append(mat)
    ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob); return ob
def compact(nv,f,ft=None):
    used=np.unique([i for q in f for i in q]); m=-np.ones(nv,int); m[used]=np.arange(len(used)); return used,[[m[i] for i in q] for q in f]
def skin(ob,w,ids,rig):  # w: dict bone->dense array over source verts; ids: source index of each mesh vertex (or None)
    for b,a in w.items():
        a=a if ids is None else a[ids]; nz=np.nonzero(a>1e-3)[0]
        if len(nz)==0: continue
        g=ob.vertex_groups.new(name=b)
        for i in nz: g.add([int(i)],float(a[i]),'REPLACE')
    m=ob.modifiers.new('rig','ARMATURE'); m.object=rig; ob.parent=rig
def clo_weights(w,c): return {b:(a[c.tri]*c.w).sum(1).clip(0,1) for b,a in w.items()}

# ---------------- materials ----------------
def img(path,cs='sRGB'):
    i=bpy.data.images.load(path,check_existing=True); i.colorspace_settings.name=cs; return i
def material(name,color=None,normal=None,rough=0.5,orm=None,alpha=False,metal=0.0,sss=0.0,nstr=1.0,spec=0.5,double=False,tint=None,bump=None,bumpd=0.001):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; L=m.node_tree.links; b=n['Principled BSDF']; b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Specular IOR Level'].default_value=spec
    if isinstance(color,(tuple,list)): b.inputs['Base Color'].default_value=(*color[:3],1)
    elif color:
        t=n.new('ShaderNodeTexImage'); t.image=img(color); out=t.outputs['Color']
        L.new(out,b.inputs['Base Color'])
        if alpha: L.new(t.outputs['Alpha'],b.inputs['Alpha'])
    if orm:
        t=n.new('ShaderNodeTexImage'); t.image=img(orm,'Non-Color'); s=n.new('ShaderNodeSeparateColor'); L.new(t.outputs['Color'],s.inputs['Color']); L.new(s.outputs['Green'],b.inputs['Roughness']); L.new(s.outputs['Blue'],b.inputs['Metallic'])
    if normal:
        t=n.new('ShaderNodeTexImage'); t.image=img(normal,'Non-Color'); nm=n.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value=nstr; L.new(t.outputs['Color'],nm.inputs['Color']); L.new(nm.outputs['Normal'],b.inputs['Normal'])
    if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(1,.35,.2); b.inputs['Subsurface Scale'].default_value=0.006
    m.use_backface_culling=not double; return m

# ---------------- scene / render ----------------
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; bpy.ops.preferences.addon_enable(module='cycles')
    p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='OPTIX'; p.get_devices()
    for d in p.devices: d.use=d.type!='CPU'
    s.render.engine='CYCLES'; s.cycles.device='GPU'; s.cycles.samples=64; s.cycles.use_denoising=True; s.cycles.transparent_max_bounces=32; s.render.use_persistent_data=True
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.05,.055,.06,1); w.node_tree.nodes['Background'].inputs[1].default_value=1
    c=bpy.data.cameras.new('cam'); co=bpy.data.objects.new('cam',c); s.collection.objects.link(co); s.camera=co; c.clip_start=0.01; return s
def aim(o,t): o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
def light(loc,tgt,e,size,col=(1,1,1)):
    l=bpy.data.lights.new('key','AREA'); l.energy=e; l.size=size; l.color=col; o=bpy.data.objects.new('light',l); o.location=loc; bpy.context.scene.collection.objects.link(o); aim(o,tgt); return o
def clear_lights():
    for o in [o for o in bpy.data.objects if o.type=='LIGHT']: bpy.data.objects.remove(o)
def studio(h=1.6,mood='soft',k=1.0):
    clear_lights(); t=(0,0,h)
    if mood=='soft':
        light((-.9,-1.3,h+.55),t,26*k,.6,(1,.95,.88)); light((1.3,-1.0,h+.1),t,7*k,1.2,(.8,.9,1)); light((.7,1.2,h+.6),t,15*k,.5,(.88,.94,1)); light((-.9,1.1,h+.3),t,7*k,.5,(1,.9,.8))
    elif mood=='body':
        light((-2.0,-2.6,h+1.2),(0,0,h*.6),150*k,1.0,(1,.95,.88)); light((2.6,-1.8,h),(0,0,h*.55),45*k,1.8,(.8,.9,1)); light((1.4,2.2,h+1),(0,0,h*.6),80*k,.8,(.88,.94,1)); light((-1.8,2,h+.4),(0,0,h*.5),40*k,.8,(1,.92,.85))
    elif mood=='horror':
        light((.5,-1.2,h-.5),t,9*k,.25,(.85,1,.9)); light((-.9,.8,h+.7),t,26*k,.4,(.7,.9,1)); light((1.2,.6,h+.2),t,8*k,.5,(1,.7,.5))
def shot(path,loc,tgt,lens=70,size=(700,700),samples=None):
    s=bpy.context.scene; co=s.camera; co.data.lens=lens; co.location=loc; aim(co,tgt); s.render.resolution_x,s.render.resolution_y=size
    s.render.resolution_percentage=int(os.environ.get('PCT','100'))
    if samples: s.cycles.samples=samples
    s.render.filepath=path if os.path.isabs(path) else os.path.join(HERE,'out',path); bpy.ops.render.render(write_still=True); return s.render.filepath
