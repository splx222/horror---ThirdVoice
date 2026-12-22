# Garments: recolouring and hand-built pieces (ribbed turtleneck)
from char import *; from islands import islands
def isl(c,want): r,ids,cnt=islands(c); return np.array([r[f[0]] in want for f in c.obj.f])
@cached
def recolor(src,out,col,contrast=1.0,keep=0.0,mask=None,gamma=1.0,size=None,noise_amt=.06,seed=0):  # luminance detail of the source x new colour
    a=load(src); 
    if size: a=resize(a,size)
    l=lum(a); ref=np.median(l[(l>.03)&(l<.97)]) if ((l>.03)&(l<.97)).any() else .5; d=np.clip((l/ref),.02,3)**gamma; d=1+(d-1)*contrast; n=noise(a.shape[0],6,seed,5); d=d*(1-noise_amt+2*noise_amt*n)
    c=np.array(col)[None,None]*d[...,None]*(1-keep)+a[...,:3]*keep
    if mask is not None: c=a[...,:3]*(1-mask[...,None])+c*mask[...,None]
    return save(np.dstack([c,a[...,3]]),out)
@cached
def rib_tex(name,col,n=512,ribs=32,seed=2,rowsc=1.0):
    x=np.arange(n)/n; h=np.abs(np.sin(np.pi*x*ribs))**.55; y=np.arange(n)/n; st=.5+.5*np.sin(2*np.pi*(y[:,None]*ribs*2.6*rowsc)+np.where((np.floor(x*ribs*2).astype(int)%2)==0,0,np.pi)[None,:]); H=h[None,:]*(.8+.2*st); nz=noise(n,24,seed,4); big=noise(n,3,seed+1,4)
    c=np.array(col)[None,None]*(.45+.75*H*(.7+.6*nz))[...,None]*(.8+.4*big)[...,None]; return save(np.clip(c,0,1),name+'_rib.png'),save(normal_from_height(H,.9),name+'_rib_n.png')
def turtleneck(ch,mat,low=-.36,off=.007,collar=.052,push=None):
    """chest panel projected on the torso + folded roll collar lofted round the neck"""
    b=base(); bvh=BVHTree.FromPolygons([Vector(p) for p in ch.v],[tuple(b.f[k]) for k in BODY]); W=weights(len(ch.v)); fs=[b.f[k] for k in BODY]
    nk=conv(joint(ch.h.v,RIG['neck01']['head'])[None])[0]; hd=conv(joint(ch.h.v,RIG['head']['head'])[None])[0]; ax=(hd-nk); ax/=np.linalg.norm(ax)
    V=[];F=[];UV=[];SRC=[]
    def src(p): q,n,i,d=bvh.find_nearest(Vector(p)); f=fs[i]; dd=np.linalg.norm(ch.v[f]-np.array(q),axis=1); ww=1/np.maximum(dd,1e-4)**2; return f,ww/ww.sum()
    # collar: radius of the neck at height t along the neck axis, for each angle
    nA=64; up=np.linspace(0,1,9); e1=np.array([1.,0,0]); e2=np.cross(ax,e1); e2/=np.linalg.norm(e2)
    def rad(h,th,start=.13):
        o=nk+ax*h; dr=e1*np.cos(th)+e2*np.sin(th); r=bvh.ray_cast(Vector(o+dr*start),Vector(-dr),start); return (start-r[3]) if r[0] is not None else .05
    hs=np.linspace(-.005,.075,17); TH=np.linspace(0,2*np.pi,nA,endpoint=False); R=np.array([[min(rad(h,t),.082+.15*max(0,.02-h)) for t in TH] for h in hs]); R=np.minimum(R,np.median(R,1)[:,None]*1.28)
    for _ in range(3): R=(np.roll(R,1,1)+R*2+np.roll(R,-1,1))/4
    Rh=lambda h:np.array([np.interp(h,hs,R[:,j]) for j in range(nA)])
    top=.062; prof=[(-.004,.004),(.01,.0045),(.03,.0045),(.048,.005),(top-.003,.006),(top,.0085),(top-.002,.0115),(top-.010,.0138),(top-.024,.0145),(top-.038,.0150),(top-collar+.004,.0152),(top-collar,.0125),(top-collar+.003,.008)]
    rng=np.random.default_rng(4); wob=lap1(rng.normal(size=nA),6); o0=len(V)
    for i,(h,of) in enumerate(prof):
        rr=Rh(h if i<6 else max(h,.01))+of+(.0016*wob if i>5 else 0)
        dz=.004*np.sin(TH-1.1) if i>4 else 0*TH
        for j,t in enumerate(TH):
            p=nk+ax*(h+dz[j]*(1 if i>4 else 0))+(e1*np.cos(t)+e2*np.sin(t))*rr[j]; V.append(p); UV.append((j/nA*2.0,.02+i*.075)); SRC.append(src(p))
    FT=[]; 
    for i in range(len(prof)-1):
        for j in range(nA): a=o0+i*nA+j; q=o0+i*nA+(j+1)%nA; F.append((a,q,q+nA,a+nA)); FT.append([(j,i),(j+1,i),(j+1,i+1),(j,i+1)])
    nc=len(F)
    # chest panel
    nx,nz=41,46; xs=np.linspace(-.155,.155,nx); zs=np.linspace(nk[2]+low,nk[2]+.018,nz); Y=np.zeros((nz,nx))
    for a,z in enumerate(zs):
        for c_,x in enumerate(xs):
            r=bvh.ray_cast(Vector((x,-.6,z)),Vector((0,1,0)),1.2); Y[a,c_]=r[0][1] if r[0] is not None and r[0][1]<.06 else np.nan
    for a in range(nz):
        row=Y[a]; ok=~np.isnan(row); Y[a]=np.interp(xs,xs[ok],row[ok]) if ok.any() else Y[a-1]
    Z=Y.copy()
    for _ in range(14):   # tension: cloth bridges hollows, never sinks below the body
        P=np.pad(Z,1,'edge'); Z=np.minimum((P[:-2,1:-1]+P[2:,1:-1]+P[1:-1,:-2]+P[1:-1,2:])/4,Y)
    o1=len(V)
    for a,z in enumerate(zs):
        for c_,x in enumerate(xs): p=np.array([x,Z[a,c_]-off,z]); V.append(p); UV.append(None); SRC.append(src(p))
    for a in range(nz-1):
        for c_ in range(nx-1):
            i=o1+a*nx+c_
            if zs[a+1]>nk[2]-.075 and abs(xs[c_]+xs[c_+1])/2>.062+max(0,(nk[2]-.0-zs[a+1]))*.75: continue
            F.append((i,i+1,i+nx+1,i+nx)); FT.append([(c_,a),(c_+1,a),(c_+1,a+1),(c_,a+1)])
    uv=[];ft=[]
    for k,q in enumerate(FT):
        t=[]
        for (j,i) in q:
            uv.append((j/nA*2.0,.02+i*.075) if k<nc else (j/(nx-1)*1.9,i/(nz-1)*2.1)); t.append(len(uv)-1)
        ft.append(t)
    ob=mesh(ch.n+'_knit',np.array(V),F,np.array(uv),ft,mat); ch.parts['knit']=ob; ch.pw=getattr(ch,'pw',{}); ch.pw['knit']={b_:np.array([a[f]@w for f,w in SRC]) for b_,a in W.items()}; return ob
def lap1(x,k):
    for _ in range(k): x=(np.roll(x,1)+2*x+np.roll(x,-1))/4
    return x/abs(x).max()
