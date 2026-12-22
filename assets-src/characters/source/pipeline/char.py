# Character assembly on top of core.py
from core import *
from mathutils.bvhtree import BVHTree
OUT=os.path.join(HERE,'out'); TEX=os.path.join(HERE,'tex'); os.makedirs(OUT,exist_ok=True); os.makedirs(TEX,exist_ok=True)
BODY=[k for k,g in enumerate(base().g) if g=='body']
import hashlib,functools
def cached(fn):   # texture makers: same arguments + same code -> reuse the files on disk
    @functools.wraps(fn)
    def g(*a,**k):
        key=hashlib.md5((fn.__code__.co_code.hex()+repr(fn.__code__.co_consts)+repr(a)+repr(sorted(k.items()))).encode()).hexdigest(); f=os.path.join(TEX,'cache_'+key+'.json')
        if os.path.exists(f):
            r=json.load(open(f)); 
            if all(os.path.exists(p) and abs(os.path.getmtime(p)-t)<1 for p,t in r['f']): return r['f'][0][0] if r['one'] else tuple(p for p,_ in r['f'])
        r=fn(*a,**k); ps=[r] if isinstance(r,str) else list(r); json.dump({'one':isinstance(r,str),'f':[(p,os.path.getmtime(p)) for p in ps]},open(f,'w')); return r
    return g
# ---- images as numpy ----
def load(p):
    im=bpy.data.images.load(p,check_existing=False); w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h,w,4)   # row 0 = bottom, sRGB values
def save(a,name,fmt='PNG'):
    p=name if os.path.isabs(name) else os.path.join(TEX,name); h,w=a.shape[:2]
    if a.shape[2]==3: a=np.dstack([a,np.ones((h,w),a.dtype)])
    im=bpy.data.images.new('tmp',w,h,alpha=True); im.alpha_mode='STRAIGHT'; im.pixels.foreach_set(np.clip(a,0,1).astype(np.float32).ravel()); im.filepath_raw=p; im.file_format=fmt; im.save(); bpy.data.images.remove(im); return p
def lum(a): return a[...,0]*.3+a[...,1]*.59+a[...,2]*.11
def blur(a,r):  # separable box blur x3, wraps
    r=int(r)
    if r<1: return a
    for _ in range(3):
        for ax in(0,1):
            c=np.cumsum(np.concatenate([np.take(a,range(-r-1,0),ax),a,np.take(a,range(0,r),ax)],ax),ax,dtype=np.float64); n=a.shape[ax]
            a=(np.take(c,range(2*r+1,n+2*r+1),ax)-np.take(c,range(0,n),ax))/(2*r+1)
    return a.astype(np.float32)
def noise(n,scale,seed=0,oct=4):  # tiling fractal noise 0..1, n x n (kept on disk: the slowest part of a build)
    if n>=1024:
        p=os.path.join(TEX,f'noise_{n}_{scale}_{seed}_{oct}.npy')
        if os.path.exists(p):
            try: return np.load(p).astype(np.float32)
            except Exception: pass
        a=_noise(n,scale,seed,oct); q=p+f'.{os.getpid()}.npy'; np.save(q,a.astype(np.float16))
        try: os.replace(q,p)
        except OSError: pass
        return a
    return _noise(n,scale,seed,oct)
def _noise(n,scale,seed=0,oct=4):
    r=np.random.default_rng(seed); o=np.zeros((n,n),np.float32); amp=1; tot=0
    for k in range(oct):
        c=max(2,int(scale*2**k)); 
        if c>n: break
        g=r.random((c,c)).astype(np.float32); x=np.arange(n)*c/n; i=x.astype(int); f=x-i; f=f*f*(3-2*f); j=(i+1)%c
        gx=g[:,i]*(1-f)+g[:,j]*f; o+=amp*(gx[i,:]*(1-f)[:,None]+gx[j,:]*f[:,None]); tot+=amp; amp*=.5
    return o/tot
def normal_from_height(h,s=2.0):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*s; z=np.ones_like(h); l=np.sqrt(dx*dx+dy*dy+1); return np.dstack([-dx/l*.5+.5,-dy/l*.5+.5,z/l*.5+.5])
def raster(uv,tris,vals,n):  # bake per-corner values (ntri,3,c) into an n x n map -> (map, mask)
    vals=np.asarray(vals,np.float32); c=vals.shape[2]; out=np.zeros((n,n,c),np.float32); m=np.zeros((n,n),bool); P=uv[tris]*n-.5
    for t in range(len(tris)):
        a,b,d=P[t]; x0,y0=np.floor(P[t].min(0)).astype(int)-1; x1,y1=np.ceil(P[t].max(0)).astype(int)+2; x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,n),min(y1,n)
        if x1<=x0 or y1<=y0: continue
        den=(b[1]-d[1])*(a[0]-d[0])+(d[0]-b[0])*(a[1]-d[1])
        if abs(den)<1e-9: continue
        X,Y=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1)); u=((b[1]-d[1])*(X-d[0])+(d[0]-b[0])*(Y-d[1]))/den; v=((d[1]-a[1])*(X-d[0])+(a[0]-d[0])*(Y-d[1]))/den; w=1-u-v
        e=.75/max(1,np.sqrt(abs(den))); k=(u>=-e)&(v>=-e)&(w>=-e); yy,xx=Y[k],X[k]
        out[yy,xx]=u[k][:,None]*vals[t,0]+v[k][:,None]*vals[t,1]+w[k][:,None]*vals[t,2]; m[yy,xx]=True
    return out,m
def body_map(val,n=1024):  # val: (nv,c) on base verts -> UV map
    b=base(); T=[];I=[]
    for k in BODY:
        f,t=b.f[k],b.ft[k]
        for q in range(1,len(f)-1): T.append((t[0],t[q],t[q+1])); I.append((f[0],f[q],f[q+1]))
    return raster(b.vt,np.array(T),np.asarray(val)[np.array(I)],n)
def resize(a,n):
    h=a.shape[0]
    if h==n: return a
    if h>n: k=h//n; return a[:n*k,:n*k].reshape(n,k,n,k,-1).mean((1,3))
    x=(np.arange(n)+.5)*h/n-.5; i=np.clip(np.floor(x).astype(int),0,h-1); j=np.clip(i+1,0,h-1); f=np.clip(x-i,0,1).astype(np.float32)
    r=a[i]*(1-f)[:,None,None]+a[j]*f[:,None,None]; return r[:,i]*(1-f)[None,:,None]+r[:,j]*f[None,:,None]
# ---- landmarks on the base mesh ----
def smooth(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
class Char:
    def __init__(s,name,human): s.n=name; s.h=human; s.parts={}; s.w=None; s.v=conv(human.v); s.keys={}; s.scale=1
    def bodypoly(s,keep=None): return [k for k in BODY if keep is None or keep(k)]
    def add_body(s,mat,hide=()):
        b=base(); hide=set(hide); s.bk=[k for k in BODY if not all(i in hide for i in b.f[k])]; s.bi,f=compact(len(s.v),[b.f[k] for k in s.bk]); ob=mesh(s.n+'_body',s.v[s.bi],f,b.vt,[b.ft[k] for k in s.bk],mat); s.parts['body']=ob; ob['src']='body'; return ob
    def add_clo(s,key,c,mat,faces=None,push=0,fn=None):  # faces: bool per face
        v=conv(c.fit(s.h.v)); ks=range(len(c.obj.f)) if faces is None else np.nonzero(faces)[0]; ids,f=compact(len(v),[c.obj.f[k] for k in ks]); v=v[ids]
        ob=mesh(s.n+'_'+key,v,f,c.obj.vt,[c.obj.ft[k] for k in ks],mat); s.parts[key]=ob; ob['clo']=1; s.keys[key]=(c,ids); return ob
@cached
def eye_tex(name,tex,iris=(1,1,1),sclera=(1,1,1),sat_=1.0):
    a=load(os.path.join(SYS,f'eyes/materials/{tex}.png')); sat=a[...,:3].max(2)-a[...,:3].min(2); l=lum(a); m=np.clip((l-.72)/.12,0,1)*np.clip((.22-sat)/.08,0,1); m=blur(m[...,None],1); a[...,:3]=l[...,None]+(a[...,:3]-l[...,None])*sat_; a[...,:3]=a[...,:3]*(np.array(iris)*(1-m)+np.array(sclera)*m); return save(a,name+'_eye.png')
def eyes(ch,tex='grey_eye',iris=(.62,.66,.62),sclera=(.80,.76,.73),sat=1.0):
    c=clo(os.path.join(SYS,'eyes/high-poly')); m=material(ch.n+'_eye',color=eye_tex(ch.n,tex,iris,sclera,sat),rough=.08,alpha=True,spec=.6); return ch.add_clo('eyes',c,m)
def brows(ch,n='eyebrow006',col=(.12,.075,.045)):
    p=os.path.join(SYS,'eyebrows',n); p=p if os.path.isdir(p) else pack('eyebrows01','eyebrows',n); c=clo(p); a=load(c.tex()); a[...,:3]=np.array(col)*(.75+.5*lum(a)[...,None]); m=material(ch.n+'_brow',color=save(a,ch.n+'_brow.png'),rough=.7,alpha=True,double=True,spec=.2); return ch.add_clo('brows',c,m)
def lashes(ch,n='eyelashes02',col=(.05,.03,.02)):
    c=clo(os.path.join(SYS,'eyelashes',n)); a=load(c.tex()); a[...,:3]=np.array(col); m=material(ch.n+'_lash',color=save(a,ch.n+'_lash.png'),rough=.7,alpha=True,double=True,spec=.2); return ch.add_clo('lashes',c,m)
def teeth(ch):
    c=clo(os.path.join(SYS,'teeth/teeth_base')); m=material(ch.n+'_teeth',color=c.tex(),rough=.3,spec=.5); return ch.add_clo('teeth',c,m)
# ---------------- pose: relaxed stance becomes the rest pose ----------------
def rot(axis,deg): return np.array(Matrix.Rotation(math.radians(deg),4,Vector(axis)))
TW=1
def finger_axis(ch,sd):
    a=conv(joint(ch.h.v,RIG[f'finger2-1{sd}']['head'])[None])[0]; b=conv(joint(ch.h.v,RIG[f'finger5-1{sd}']['head'])[None])[0]; d=b-a; return d/np.linalg.norm(d)
def pose_mats(ch,pose):  # pose: bone -> list of (axis, degrees) in rest/world axes, applied about the bone head after its parent; returns bone -> 4x4 (rest space -> posed)
    H={b:conv(joint(ch.h.v,RIG[b]['head'])[None])[0] for b in KEEP}; M={}
    def get(b):
        if b in M: return M[b]
        p=RIG[b]['parent']; R=np.eye(4)
        for ax,dg in pose.get(b,[]): R=rot(ax,dg)@R
        T=np.eye(4); T[:3,3]=H[b]; Ti=np.eye(4); Ti[:3,3]=-H[b]; L=T@R@Ti; M[b]=(get(keep_of(p)) if p else np.eye(4))@L; return M[b]
    for b in KEEP: get(b)
    return M,H
def bone_dir(ch,a,b): d=conv(joint(ch.h.v,RIG[b]['head'])[None])[0]-conv(joint(ch.h.v,RIG[a]['head'])[None])[0]; return d/np.linalg.norm(d)
def relaxed(ch,arm=37,elbow=9,curl=(14,20,16),spread=0,legs=5,twist=26,extra=None):
    p={}
    for sd,s in(('.L',1),('.R',-1)):
        ax=finger_axis(ch,sd)*s
        p['clavicle'+sd]=[((0,1,0),3*s)]; p['upperarm01'+sd]=[((0,1,0),(arm-3)*s),((1,0,0),4),((0,0,1),-6*s)]; la=tuple(bone_dir(ch,'lowerarm01'+sd,'wrist'+sd)); p['lowerarm01'+sd]=[(la,twist*.45*s*TW),((1,0,0),-elbow),((0,1,0),3*s)]; p['wrist'+sd]=[(la,twist*.55*s*TW),((1,0,0),-3)]
        for i in range(1,6):
            for j in(1,2,3): p[f'finger{i}-{j}{sd}']=[(tuple(ax),(curl[j-1]*(.75+.12*i) if i>1 else 6)*s*-1)]
        p['upperleg01'+sd]=[((0,1,0),legs*s)]; p['foot'+sd]=[((0,1,0),-legs*s)]
    hands_down(ch,p)
    for k,v in (extra or {}).items(): p[k]=p.get(k,[])+v
    return p
def aim_bone(ch,p,b,child,tgt,frac=1.0,roll=0):  # turn a bone (in the posed space) so that it points along tgt
    M,H=pose_mats(ch,p); d=M[b][:3,:3]@(H[child]-H[b]); d/=np.linalg.norm(d); t=np.array(tgt(d) if callable(tgt) else tgt,float); t/=np.linalg.norm(t); ax=np.cross(d,t); s=np.linalg.norm(ax)
    Mp=M[keep_of(RIG[b]['parent'])][:3,:3]
    if s>1e-5: p.setdefault(b,[]).append((tuple(Mp.T@(ax/s)),math.degrees(math.atan2(s,d@t))*frac))
    if roll: p[b].append((tuple(Mp.T@t),roll))
    return p
def hands_down(ch,p,down=.55,thumb=.45):
    for sd in('.L','.R'):
        M,H=pose_mats(ch,p); fa=M['lowerarm01'+sd][:3,:3]@(H['wrist'+sd]-H['lowerarm01'+sd]); fa/=np.linalg.norm(fa); aim_bone(ch,p,'wrist'+sd,'finger3-1'+sd,fa*(1-down)+np.array([0,0,-1])*down)
        M,H=pose_mats(ch,p); hd=M['wrist'+sd][:3,:3]@(H['finger3-1'+sd]-H['wrist'+sd]); aim_bone(ch,p,'finger1-1'+sd,'finger1-3'+sd,hd,thumb)
    return p
def lbs(v,w,M):  # w: dict bone->(n)
    out=np.zeros_like(v); vh=np.c_[v,np.ones(len(v))]; tot=np.zeros(len(v))
    for b,a in w.items():
        nz=a>1e-4
        if nz.any(): out[nz]+=a[nz][:,None]*(vh[nz]@M[b].T)[:,:3]; tot[nz]+=a[nz]
    tot[tot==0]=1; return out/tot[:,None]
def adjacency(ob):
    n=len(ob.data.vertices); e=np.empty(len(ob.data.edges)*2,int); ob.data.edges.foreach_get('vertices',e); e=e.reshape(-1,2); return n,e
def lap(x,n,e,it,lam=.5,pin=None):
    d=np.bincount(e.ravel(),minlength=n)[:,None].clip(1)
    for _ in range(it):
        s=np.zeros_like(x); np.add.at(s,e[:,0],x[e[:,1]]); np.add.at(s,e[:,1],x[e[:,0]]); y=x+(s/d-x)*lam; x=y if pin is None else np.where(pin[:,None],x,y)
    return x
def vnormals(v,ob):
    me=ob.data; n=np.zeros_like(v); 
    for p in me.polygons:
        f=list(p.vertices); a=np.cross(v[f[1]]-v[f[0]],v[f[-1]]-v[f[0]]); n[f]+=a
    return n/np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None]
def delta_mush(rest,posed,ob,it):  # keep volume and folds at bent joints (rest detail re-applied on the smoothed pose)
    n,e=adjacency(ob); rs=lap(rest,n,e,it); ps=lap(posed,n,e,it); rn=vnormals(rs,ob); pn=vnormals(ps,ob)
    first=np.zeros(n,int); first[e[:,0]]=e[:,1]; first[e[:,1]]=e[:,0]
    def fr(v,nn): t=v[first]-v; t-=nn*(t*nn).sum(1)[:,None]; t/=np.maximum(np.linalg.norm(t,axis=1),1e-9)[:,None]; return np.stack([t,np.cross(nn,t),nn],2)
    d=rest-rs; loc=np.einsum('nij,ni->nj',fr(rs,rn),d); return ps+np.einsum('nij,nj->ni',fr(ps,pn),loc)
def set_co(ob,v): ob.data.vertices.foreach_set('co',np.asarray(v,np.float32).ravel()); ob.data.update()
def get_co(ob): a=np.empty(len(ob.data.vertices)*3,np.float32); ob.data.vertices.foreach_get('co',a); return a.reshape(-1,3).astype(float)
def finalize(ch,pose,exprs={},mush={},floor=True):
    """skin every part, move it into the pose, make that the rest pose, add expression shape keys, bind to the rig"""
    W=weights(len(ch.v)); M,H=pose_mats(ch,pose); rig=make_rig(ch.h.v,ch.n+'_rig'); ch.rig=rig; ch.M=M
    data={}
    rm=getattr(ch,'remap',{})
    for k,ob in ch.parts.items():
        v=get_co(ob); src=ch.keys.get(k)
        if k=='body' and hasattr(ch,'bi'): w={b:a[ch.bi] for b,a in W.items()}
        elif k in getattr(ch,'over',()): w=ch.pw[k]
        elif src: c,ids=src; w={b:a[ids] for b,a in clo_weights(W,c).items()}
        else: w=ob.get('_w') and None or ch.pw[k]
        for a_,b_ in rm.get(k,{}).items():
            for q_ in [x for x in w if x==a_ or (a_.endswith('*') and x.startswith(a_[:-1]))]: s_=q_[-2:] if q_[-2]=='.' else ''; w={**w,b_+s_:w.get(b_+s_,0)+w[q_]}; w.pop(q_)
        p=lbs(v,w,M)
        if mush.get(k): p=delta_mush(v,p,ob,mush[k])
        data[k]=(v,w,p)
    lo=min(p[:,2].min() for v,w,p in data.values()) if floor else 0; ch.lo=lo; off=np.array([0,0,-lo])
    # pose the armature data itself
    bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT')
    for b in KEEP:
        e=rig.data.edit_bones[b]; m=Matrix(M[b].tolist()); e.transform(m); e.head=e.head+Vector(off); e.tail=e.tail+Vector(off)
    bpy.ops.object.mode_set(mode='OBJECT')
    for k,ob in ch.parts.items():
        v,w,p=data[k]; keep_n=None
        if ob.data.has_custom_normals:
            nn=np.empty(len(ob.data.loops)*3,np.float32); ob.data.corner_normals.foreach_get('vector',nn); keep_n=nn.reshape(-1,3)
        set_co(ob,p+off)
        if keep_n is not None:
            R=M['head'][:3,:3]; ob.data.normals_split_custom_set([tuple(x) for x in keep_n@R.T])
        if exprs and k in('body','eyes','brows','lashes','teeth','cap','tears'):
            ob.shape_key_add(name='Basis')
            for en,units in exprs.items():
                dv=ch.h.delta(units) if isinstance(units,dict) else units
                if k=='body': d=conv(ch.h.v+dv)[ch.bi]-ch.v[ch.bi]; d=lap(d,*adjacency(ob),4,.5) if en=='scream' else d
                elif k in getattr(ch,'follow',{}): d=(conv(ch.h.v+dv)-ch.v)[ch.follow[k]]
                elif ch.keys.get(k):
                    if k=='eyes': continue
                    c,ids=ch.keys[k]; d=(conv(c.fit(ch.h.v+dv))-conv(c.fit(ch.h.v)))[ids]
                else: continue
                if abs(d).max()<1e-5: continue
                
                if k=='teeth' and isinstance(units,dict) and units.get('mouth-open',0)>.8: g=v+d; m0=g.mean(0); d=(g-m0)*np.array([.80,.90,.96])+m0+np.array([0,.005,0])-v
                sk=ob.shape_key_add(name=en); q=lbs(v+d,w,M)+off+(p-lbs(v,w,M)); sk.data.foreach_set('co',q.astype(np.float32).ravel()); sk.value=0
        skin(ob,w,None,rig)
    return rig
def expr(ch,**kw):
    for ob in ch.parts.values():
        if ob.data.shape_keys:
            for kb in ob.data.shape_keys.key_blocks: kb.value=kw.get(kb.name,0) if kb.name!='Basis' else 0

def savechar(ch,name):
    r=ch.rig; hd=r.data.bones['eye.L'].head_local; r['eye']=list(hd); r['top']=float(max(get_co(ch.parts['body'])[:,2])) if 'body' in ch.parts else 1.7
    for k in('L','R'): r['hand'+k]=list(r.data.bones['finger3-1.'+k].head_local)
    os.makedirs(os.path.join(HERE,'blend'),exist_ok=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'blend',name+'.blend'),compress=False)

# ---------------- face paint in world space -> skin texture ----------------
def spot(v,c,r): d=(v-np.array(c))/np.array(r); return np.exp(-(d*d).sum(1))
def paint(ch,sk,layers,n=1024):  # layers: list of (vertex mask, multiply colour)
    m,_=body_map(np.stack([l[0] for l in layers],1),n); m=blur(resize(m,sk.shape[0]),2)
    for i,(_,col) in enumerate(layers): k=np.clip(m[...,i:i+1],0,1); sk[...,:3]*=1-k+k*np.array(col)
    return sk
@cached
def skin_normal(name,wrinkle,amount=1.0,pores=.05,n=2048,extra=None):   # creases from an aged skin photo + procedural pores
    a=resize(load(wrinkle),n); l=lum(a); hp=l-blur(l[...,None],8)[...,0]; H=np.clip(hp,-.12,.06)*4*amount+pores*(noise(n,300,1,2)+.6*noise(n,150,2,2)); return save(normal_from_height(H,1.7),name+'_skin_n.png')
def lip_mask(sk): r=sk[...,0]-sk[...,1]; b=blur(r[...,None],40)[...,0]; return np.clip((r-b-.035)/.08,0,1)

EXPR={'cry':{'eyebrows-*-inner-up':1.0,'eyebrows-*-down':.25,'eye-*-slit':.55,'mouth-depression':.75,'mouth-retraction':.35,'mouth-elevation':.35,'nose-*-elevation':.35,'mouth-part-later':.25,'neck-platysma':.25},
 'smile':{'mouth-corner-puller':.75,'mouth-retraction':.15,'eye-*-slit':.12},
 'frozen':{'eye-*-opened-up':.40,'mouth-part-later':.10},
 'talk':{'mouth-open':.45,'mouth-protusion':.15},
 'blink':{'eye-*-closure':.9},
 'scream':{'mouth-open':1.0,'mouth-retraction':.15,'mouth-upward-retraction':.12,'eye-*-opened-up':.8,'eyebrows-*-inner-up':.5,'neck-platysma':.7,'nose-*-elevation':.3}}

def stretch(ch_or_h,scales):  # scales: bone -> factor along the bone (children move with it); works on the base mesh, in MakeHuman space
    h=ch_or_h; W=weights(len(h.v)); nxt={'upperarm01':'lowerarm01','lowerarm01':'wrist','upperleg01':'lowerleg01','lowerleg01':'foot','neck01':'neck03','neck03':'head','spine03':'spine02','spine02':'spine01','spine01':'neck01'}; M={}
    H={b:joint(h.v,RIG[b]['head']) for b in KEEP}
    def get(b):  # (A,t): v -> A v + t
        if b in M: return M[b]
        p=RIG[b]['parent']; A,t=get(keep_of(p)) if p else (np.eye(3),np.zeros(3)); f=scales.get(b,scales.get(b[:-2],1)); o=np.zeros(3); S=np.eye(3)
        kb=b[:-2] if b[-2]=='.' else b
        if f!=1 and kb in nxt:
            c=nxt[kb]+(b[-2:] if b[-2]=='.' else ''); d=H[c]-H[b]; L=np.linalg.norm(d); d/=L; S=np.eye(3)+(f-1)*np.outer(d,d); M[b+'#']=d*L*(f-1)
        sh=np.zeros(3); 
        if p: sh=shift(keep_of(p))
        M[b]=(S,H[b]+sh-S@H[b]); return M[b]
    def shift(b):
        p=RIG[b]['parent']; get(b); return (shift(keep_of(p)) if p else np.zeros(3))+M.get(b+'#',np.zeros(3))
    out=np.zeros_like(h.v)
    for b,a in W.items(): A,t=get(b); nz=a>1e-5; out[nz]+=a[nz][:,None]*(h.v[nz]@A.T+t)
    tot=sum(W.values()); keep=tot<.5; out[keep]=h.v[keep]
    # helper geometry (joint cubes, clothing helpers) carries no weights: move it with the nearest body bone
    idx=np.nonzero(keep)[0]; bd=np.nonzero(~keep)[0]
    from mathutils.kdtree import KDTree
    kd=KDTree(len(bd)); [kd.insert(Vector(h.v[i]),n) for n,i in enumerate(bd)]; kd.balance()
    for i in idx: q=kd.find(Vector(h.v[i])); j=bd[q[1]]; out[i]=h.v[i]+(out[j]-h.v[j])
    h.v=out; return h
def veins(n,seed=0,scale=5,w=.035):  # branching vein pattern 0..1
    a=noise(n,scale,seed,5); b=noise(n,scale*2.3,seed+7,4); r=np.clip(1-abs(a-.5)/w,0,1)**1.5; r2=np.clip(1-abs(b-.5)/(w*.7),0,1)**1.5; m=np.clip((noise(n,3,seed+3,3)-.42)/.15,0,1); return np.clip(r*.8+r2*.5,0,1)*m
def grime(src,out,ch,part,amount=.6,col=(.05,.045,.035),zlo=.0,zhi=.5,seed=0,extra=None):   # dirt creeping up from the hems, in the garment's own UV space
    a=load(src); n=a.shape[0]; ob=ch.parts[part]; me=ob.data; me.calc_loop_triangles(); uv=np.empty(len(me.loops)*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); lt=np.array([t.loops for t in me.loop_triangles]); vt=np.array([t.vertices for t in me.loop_triangles]); v=get_co(ob)
    k=1-smooth(v[:,2],zlo,zhi)
    if extra is not None: k=np.maximum(k,extra(v))
    m,_=raster(uv,lt,k[vt][...,None],1024); m=blur(resize(m,n),3)[...,0]; ns=noise(n,7,seed,6); g=np.clip((m*1.25+ns*.9-.85)/.35,0,1)*amount; g=np.maximum(g,np.clip((ns-.62)/.12,0,1)*amount*.45); a[...,:3]=a[...,:3]*(1-g[...,None])+np.array(col)*g[...,None]*(.6+.8*noise(n,60,seed+2,3)[...,None]); return save(a,out)

def uncover(ch,dele,bones=('lowerarm01','wrist','finger','lowerleg01','foot','toe'),thr=.35):  # keep limb skin even where the garment would hide it (sleeves too short)
    W=weights(len(ch.v)); k=sum(a for b,a in W.items() if b.startswith(tuple(bones))); return {i for i in dele if k[i]<thr}

def along(ch,a,b):  # position of every base vertex along the joint line a->b (0..1)
    A=conv(joint(ch.h.v,RIG[a]['head'])[None])[0]; B=conv(joint(ch.h.v,RIG[b]['head'])[None])[0]; d=B-A; return ((ch.v-A)@d)/(d@d)
def uncover2(ch,dele,arm=.70,leg=.80):
    W=weights(len(ch.v)); keep=np.zeros(len(ch.v),bool)
    for s in('.L','.R'):
        fa=W['lowerarm01'+s]+sum(a for k,a in W.items() if k.endswith(s) and k.startswith(('wrist','finger'))); keep|=(fa>.5)&(along(ch,'lowerarm01'+s,'wrist'+s)>arm)
        sh=W['lowerleg01'+s]+W['foot'+s]+W['toe1-1'+s]; keep|=(sh>.5)&(along(ch,'lowerleg01'+s,'foot'+s)>leg)
    return {i for i in dele if not keep[i]}
def tuck(ch,keys,eps=.004,reach=.02):  # push skin that pokes through a garment back under it (after posing)
    ob=ch.parts['body']; v=get_co(ob); n=vnormals(v,ob); moved=np.zeros(len(v),bool)
    for k in keys:
        o=ch.parts[k]; cv=get_co(o); bvh=BVHTree.FromPolygons([Vector(p) for p in cv],[tuple(p.vertices) for p in o.data.polygons])
        for i in range(len(v)):
            q,fn,_,d=bvh.find_nearest(Vector(v[i]),reach)
            if q is None: continue
            fn=np.array(fn); fn=fn if fn@n[i]>0 else -fn; h=(v[i]-np.array(q))@fn; side=np.linalg.norm((v[i]-np.array(q))-h*fn)
            if h>-eps and side<.004 and fn@n[i]>.35: v[i]-=fn*(h+eps); moved[i]=True
    dv=v-get_co(ob); set_co(ob,v); sk=ob.data.shape_keys
    if sk:
        for kb in sk.key_blocks: a=np.empty(len(v)*3,np.float32); kb.data.foreach_get('co',a); kb.data.foreach_set('co',(a.reshape(-1,3)+dv).astype(np.float32).ravel())
    print('tucked',int(moved.sum()))
def rescale(ch,k):  # overall size
    for o in [ch.rig]+list(ch.parts.values()):
        if o.type=='MESH':
            set_co(o,get_co(o)*k)
            if o.data.shape_keys:
                for kb in o.data.shape_keys.key_blocks: a=np.empty(len(o.data.vertices)*3,np.float32); kb.data.foreach_get('co',a); kb.data.foreach_set('co',a*k)
    bpy.context.view_layer.objects.active=ch.rig; bpy.ops.object.mode_set(mode='EDIT')
    P={e.name:(e.head*k,e.tail*k,e.roll) for e in ch.rig.data.edit_bones}
    for e in ch.rig.data.edit_bones: e.head,e.tail,e.roll=P[e.name]
    bpy.ops.object.mode_set(mode='OBJECT')

def slim(ch,part,k,bones=('upperarm01','lowerarm01')):  # tighten loose sleeves toward the arm
    ob=ch.parts[part]; v=get_co(ob); cl,ids=ch.keys[part]; W={b:a[ids] for b,a in clo_weights(weights(len(ch.v)),cl).items()}
    for s in('.L','.R'):
        for b in bones:
            nx={'upperarm01':'lowerarm01','lowerarm01':'wrist'}[b]+s; A=conv(joint(ch.h.v,RIG[b+s]['head'])[None])[0]; B=conv(joint(ch.h.v,RIG[nx]['head'])[None])[0]; d=(B-A)/np.linalg.norm(B-A); r=(v-A)-((v-A)@d)[:,None]*d; v=v-r*((1-k)*smooth(W.get(b+s,np.zeros(len(v)))+(W.get('wrist'+s,0) if b=='lowerarm01' else 0),.35,1.0))[:,None]
    set_co(ob,v)
def c0y(v): return v[:,1].mean()-.06
def lengthen(ch,part,z0,z1,folds=8,amp=.012,flare=.10,seed=2):  # draw the lower part of a jacket down into a coat, with hanging folds
    ob=ch.parts[part]; v=get_co(ob); arm=sum(a[ch.keys[part][1]] for b,a in clo_weights(weights(len(ch.v)),ch.keys[part][0]).items() if b.startswith(('upperarm','lowerarm','wrist','finger','clavicle')))
    cnt={}
    for p in ob.data.polygons:
        for k in p.edge_keys: cnt[k]=cnt.get(k,0)+1
    bd=np.array(sorted({i for k,q in cnt.items() if q==1 for i in k})); lo=v[arm<.3][:,2].min(); bd=bd[(v[bd,2]<z0)&(np.abs(v[bd,0])>.05)&(arm[bd]<.3)]      # vents: sew the two edges together
    nb={}
    for a,b_ in cnt: nb.setdefault(a,set()).add(b_); nb.setdefault(b_,set()).add(a)
    nv=v.copy()
    for i in bd:
        d=np.linalg.norm((v[bd]-v[i])*np.array([1,1,2.5]),axis=1); d[[j in nb[i] or j==i for j in bd]]=9; j=bd[d.argmin()]
        if d.min()<.045: nv[i]=(v[i]+v[j])/2
    v=nv; hx=np.array([-.069,-.047,-.024,-.01,.008,.013,.044,.068]); hz_=np.array([.0,.006,.030,.030,.030,.014,.007,.0]); fr=v[:,1]<c0y(v); lo_=lo+np.where(fr,np.interp(v[:,0],hx,hz_,left=0,right=0),0); t=np.clip((z0-v[:,2])/(z0-lo_),0,1)*(1-smooth(arm,.05,.3)); v[:,2]-=t**1.15*(lo-z1); c0=np.array([0,v[t>.5][:,1].mean(),0]); d=(v-c0)*np.array([1,1,0]); L=np.linalg.norm(d,axis=1); ph=np.arctan2(d[:,0],-d[:,1]); f=np.sin(ph*folds+.8*np.sin(ph*2+1))*.6+np.sin(ph*(folds*2-5)+2)*.4; v+=d*(flare*t)[:,None]+d/np.maximum(L,1e-6)[:,None]*(amp*f*t)[:,None]; set_co(ob,v)
    cl,ids=ch.keys[part]; w={b:a[ids] for b,a in clo_weights(weights(len(ch.v)),cl).items()}; lg=.6*t; s_=smooth(v[:,0],-.09,.09); w={k:a*(1-lg) for k,a in w.items()}; w['upperleg01.L']=w.get('upperleg01.L',0)+lg*s_; w['upperleg01.R']=w.get('upperleg01.R',0)+lg*(1-s_); ch.pw[part]=w; ch.over=getattr(ch,'over',set())|{part}
def drape(ch,key,pin,frames=26,grow_=.03,sub=1,quality=6,bend=.4,colliders=(),keep=0.0):
    """real cloth simulation on the posed garment (gravity + body collision), then it becomes the garment's shape"""
    t0=__import__('time').time(); sc=bpy.context.scene; ob=ch.parts[key]; bpy.context.view_layer.objects.active=ob
    for m in list(ob.modifiers): ob.modifiers.remove(m)
    if sub: m=ob.modifiers.new('s','SUBSURF'); m.levels=sub; m.boundary_smooth='PRESERVE_CORNERS'; bpy.ops.object.modifier_apply(modifier='s')
    v=get_co(ob); W=weights(len(ch.v)); full=lbs(ch.v,W,ch.M)+np.array([0,0,-ch.lo]); b=base(); used,f=compact(len(full),[b.f[k] for k in BODY]); col=mesh('collider',full[used],f); cols=[col]
    for k in colliders: cols.append(ch.parts[k])
    for o in cols: m=o.modifiers.new('col','COLLISION'); o.collision.thickness_outer=.003; o.collision.cloth_friction=12
    g=ob.vertex_groups.new(name='_pin'); p=np.clip(pin(v),0,1); [g.add([int(i)],float(p[i]),'REPLACE') for i in np.nonzero(p>0)[0]]
    comp=parts_of(ob,len(v)); big=np.bincount(comp).argmax(); loose=comp!=big; p2=np.nonzero(loose)[0]; [g.add([int(i)],1.0,'REPLACE') for i in p2]
    m=ob.modifiers.new('cloth','CLOTH'); s=m.settings; s.quality=quality; s.mass=.25; s.tension_stiffness=12; s.compression_stiffness=8; s.shear_stiffness=5; s.bending_stiffness=bend; s.vertex_group_mass='_pin'; s.shrink_min=-grow_; m.collision_settings.distance_min=.003; m.collision_settings.collision_quality=3; m.point_cache.frame_start=1; m.point_cache.frame_end=frames; sc.frame_start=1; sc.frame_end=frames
    for fr in range(1,frames+1): sc.frame_set(fr)
    e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); q=np.empty(len(v)*3,np.float32); e.data.vertices.foreach_get('co',q); q=q.reshape(-1,3).astype(float); 
    if loose.any(): mi=np.nonzero(~loose)[0]; nr=mi[[np.argmin(((v[mi]-x)**2).sum(1)) for x in v[p2]]]; md={k:(q[nr]-v[nr])[comp[p2]==k].mean(0) for k in set(comp[p2])}; q[p2]=v[p2]+np.array([md[k] for k in comp[p2]])
    ok=np.isfinite(q).all() and np.abs(q-v).max()<.25; print('drape',key,'moved max %.3f mean %.4f'%(np.abs(q-v).max(),np.abs(q-v).mean()),'ok' if ok else 'REJECTED',round(__import__('time').time()-t0,1),'s')
    ob.modifiers.remove(m); ob.vertex_groups.remove(g); bpy.data.objects.remove(col)
    for o in cols[1:]: [o.modifiers.remove(x) for x in list(o.modifiers) if x.type=='COLLISION']
    if ok: n,ed=adjacency(ob); set_co(ob,lap(q*(1-keep)+v*keep,n,ed,1,.3))
    sc.frame_set(1); r=ob.modifiers.new('rig','ARMATURE'); r.object=ch.rig
def scalp_tone(ch,sc,sk,front):  # the source skins have a reddish shaved scalp: replace it with the forehead's tone
    m,_=body_map(sc.mask(ch.v,soft=.16,front=front)[:,None],1024); m=blur(resize(m,sk.shape[0]),6); e=conv(joint(ch.h.v,RIG['eye.L']['head'])[None])[0]; f,_=body_map((spot(ch.v,(0,sc.front,e[2]+.05),(.03,.05,.014)))[:,None],1024); f=resize(f,sk.shape[0]); ref=(sk[...,:3]*f).sum((0,1))/f.sum(); l=lum(sk)[...,None]; lr=(l*f).sum()/f.sum(); sk[...,:3]=sk[...,:3]*(1-m*.85)+ref*(.6+.4*np.clip(l/lr,.6,1.2))*m*.85; return sk

def parts_of(ob,n):
    e=np.empty(len(ob.data.edges)*2,np.int32); ob.data.edges.foreach_get('vertices',e); e=e.reshape(-1,2); l=np.arange(n)
    while True:
        m=np.minimum(l[e[:,0]],l[e[:,1]]); q=l.copy(); np.minimum.at(q,e[:,0],m); np.minimum.at(q,e[:,1],m); q=q[q]
        if (q==l).all(): break
        l=q
    return np.unique(l,return_inverse=True)[1]
def under(ch,part,hem,k=.85,fade=.05):  # slim the trouser legs where a coat hides them, so nothing shows through
    ob=ch.parts[part]; v=get_co(ob); r=ch.rig.data.bones; a=1-k; w=smooth(v[:,2],hem,hem+fade)
    for s_,s in((1,'.L'),(-1,'.R')):
        A=np.array(r['upperleg01'+s].head_local); B=np.array(r['lowerleg01'+s].head_local); t=(v[:,2]-A[2])/(B[2]-A[2]); t=np.clip(t,-.3,1.2); ax=A+(B-A)*t[:,None]; side=(v[:,0]*s_>0); d=v-ax; d[:,2]=0; v=v-d*(a*w*side)[:,None]
    set_co(ob,v)
@cached
def fabric(name,seed=1,fold=5,depth=1.0,weave_=.35,fine=170,n=1024):
    """cloth relief: soft domain-warped folds + a weave"""
    w1,w2=noise(n,3,seed+3,3)-.5,noise(n,3,seed+7,3)-.5; I,J=np.mgrid[0:n,0:n]; r=lambda s,k,a:(lambda q:1-np.abs(2*q-1))(noise(n,s,k,3)[(I+(w1*a*n)).astype(int)%n,(J+(w2*a*n)).astype(int)%n])
    h=np.clip((r(fold,seed,.30)-.55)/.45,0,1)**2*1.0+np.clip((r(fold*2,seed+1,.16)-.6)/.4,0,1)**2*.38; h=blur(h[...,None],3)[...,0]*depth*9
    y=np.arange(n); wv=(np.sin(2*np.pi*y*fine/n)[None]*np.sin(2*np.pi*y*fine/n)[:,None])*.28+(noise(n,120,seed+5,2)-.5)*1.4
    return save(normal_from_height(h+wv*weave_,1.0),name+'_fab.png')
def split_mat(ch,part,mat,maxv=400):  # give the loose small pieces (buttons) their own material
    ob=ch.parts[part]; comp=parts_of(ob,len(ob.data.vertices)); cnt=np.bincount(comp); ob.data.materials.append(mat); k=len(ob.data.materials)-1; a=0
    for p in ob.data.polygons:
        if cnt[comp[p.vertices[0]]]<maxv: p.material_index=k; a+=1
    print('buttons',a)

def calm_red(c,sk,thr=.42,k=5):  # limit inflamed redness of the source skins, lips excluded
    V=c.v; h=c.h; m=conv(joint(h.v,RIG['oris05']['head'])[None])[0]; e=conv(joint(h.v,RIG['eye.L']['head'])[None])[0]; w=(V[:,1]<e[1]+.04)*(V[:,2]>m[2]-.08)*(1-np.clip(1.6*spot(V,(0,m[1]+.005,m[2]-.004),(.034,.05,.0125)),0,1)); w,_=body_map(w[:,None],1024); w=blur(resize(w,sk.shape[0]),4); l=lum(sk)[...,None]; ex=np.clip(((sk[...,0:1]-sk[...,1:2])/np.maximum(l,.05)-thr)*k,0,1)*w; sk[...,:3]=sk[...,:3]*(1-ex)+l*1.08*np.array([1.19,.945,.80])*ex; return sk

def tears(ch):  # wet tracks from the lower lids down the cheeks (their own part, shown only while she cries)
    b=base(); bvh=BVHTree.FromPolygons([Vector(p) for p in ch.v],[tuple(b.f[k]) for k in BODY]); e=conv(joint(ch.h.v,RIG['eye.L']['head'])[None])[0]; m=conv(joint(ch.h.v,RIG['oris05']['head'])[None])[0]; V=[];F=[]; bd=np.array(sorted({i for k in BODY for i in b.f[k]}))
    for s_,x0,x1,z1,wm in((1,e[0]-.004,.029,m[2]-.012,1.),(-1,e[0]-.002,.031,m[2]+.004,.9),(1,e[0]+.009,.043,m[2]+.030,.7),(-1,e[0]-.013,.019,m[2]+.034,.6)):
        z0=e[2]-.0105-.10*(x0-e[0])**2*8; n=22; row=[]
        for i in range(n):
            t=i/(n-1); x=(x0+(x1-x0)*t**.8+.0012*np.sin(t*9+x0*400))*s_; z=z0+(z1-z0)*t; w=.0011*wm*(.75+.35*np.sin(t*7+1))*(1+1.1*np.exp(-((t-.95)/.045)**2)); w*=np.clip((1-t)/.02+.3,0,1)
            for dx,up in((-w,.00005),(0,.00055*(1+.9*np.exp(-((t-.95)/.05)**2))*wm),(w,.00005)):
                q=bvh.ray_cast(Vector((x+dx,-.5,z)),Vector((0,1,0)),1); V.append(np.array(q[0])+np.array(q[1])*up)
        o=len(V)-3*n
        for i in range(n-1):
            for j in(0,1): a=o+i*3+j; F.append((a,a+3,a+4,a+1))
    V=np.array(V); mt=material(ch.n+'_tears',color=(.93,.95,.97),rough=.02,double=True,spec=1.0); mt.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.24; ob=mesh(ch.n+'_tears',V,F,None,None,mt); ch.parts['tears']=ob; near=bd[[np.argmin(((ch.v[bd]-p)**2).sum(1)) for p in V]]; ch.follow={'tears':near}; W=weights(len(ch.v)); ch.pw=getattr(ch,'pw',{}); ch.pw['tears']={'head':np.ones(len(V))}; return ob

def cap_mask(ch,sc,soft,**k):  # where the scalp is painted hair-dark; continued past the UV seams so no light line shows
    m,ok=body_map(sc.mask(ch.v,soft=soft,**k)[:,None],1024); g=ok.astype(np.float32).reshape(m.shape[0],m.shape[1],1); f=blur(m*g,5)/np.maximum(blur(g,5),1e-3); m=np.where(g>.5,m,f); return blur(resize(m,2048),2)
