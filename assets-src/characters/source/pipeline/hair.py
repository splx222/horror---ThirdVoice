# Hair cards: guide strands grown over the real skull, turned into bent alpha ribbons with smooth outward normals
from char import *
@cached
def atlas(name,root,mid,tip,seed=1,cols=8,W=1024,H=1024,grey=0.0,wet=0.0,fine=1):
    r=np.random.default_rng(seed); S=2; w,h=W*S,H; col=np.zeros((h,w,3),np.float32); al=np.zeros((h,w),np.float32); dep=np.zeros((h,w),np.float32); cw=w//cols; t=np.linspace(0,1,h)   # t=0 root (bottom row) .. 1 tip
    root,mid,tip=[np.array(c,float) for c in(root,mid,tip)]
    base=np.where(t[:,None]<.35,root+(mid-root)*(t[:,None]/.35),mid+(tip-mid)*((t[:,None]-.35)/.65))
    for c in range(cols):
        kind=0 if c<4 else 1 if c<6 else 2; n=int((230,95,34)[kind]*(2.1 if fine else 1)); cx=(c+.5)*cw; hw=cw*(.46,.44,.40)[kind]
        for i in range(n):
            u=r.uniform(-1,1); u=np.sign(u)*abs(u)**(.9,1.1,1.3)[kind]; q=i/n; end=1-(r.random()**1.5)*(.44,.52,.62)[kind]-.01; st=r.uniform(0,.045)**1.0 if kind<2 else r.uniform(0,.12)
            if abs(u)>.75: end*=r.uniform(.7,1)
            conv_=1-(.25+.35*r.random())*t**2.2; wob=.05*np.sin(2*np.pi*(t*r.uniform(.6,1.8)+r.random()))+.018*np.sin(2*np.pi*(t*r.uniform(3,6)+r.random())); x=cx+hw*np.clip(u*conv_+wob*(.3+t),-1.04,1.04)
            th=(1.6,1.5,1.25)[kind]*r.uniform(.8,1.5)*(.74 if fine else 1); k=(t<end)&(t>=st); a=np.clip((end-t)/.12,0,1)**.7*k*np.clip((t-st)/.02,0,1)
            br=((.74+.38*q)*r.uniform(.88,1.12)) if fine else (.55+.65*q)*r.uniform(.78,1.22); tint=np.array([1,1,1]) if r.random()>grey else np.array([1.35,1.5,1.75]); hue=np.array([r.uniform(.96,1.06),1,r.uniform(.9,1.08)])
            for o in(-2,-1,0,1,2):
                xi=np.floor(x).astype(int)+o; cov=np.clip(th*.5+.5-abs(xi+.5-x),0,1)*a; g=(xi>=0)&(xi<w)&(cov>0); yy=np.nonzero(g)[0]; xx=xi[g]; cv=cov[g][:,None]
                shade=1-.35*abs(o)/2; col[yy,xx]=col[yy,xx]*(1-cv)+(base[yy]*br*tint*hue*shade)*cv; al[yy,xx]=1-(1-al[yy,xx])*(1-cv[:,0]); dep[yy,xx]=dep[yy,xx]*(1-cv[:,0])+q*cv[:,0]
    col=col.reshape(h,W,S,3).mean(2); al=al.reshape(h,W,S).mean(2); dep=dep.reshape(h,W,S).mean(2)
    # bleed colour outward so mip/nearest filtering never shows black fringes
    f=np.where(al[...,None]>.05,col/np.maximum(al,.05)[...,None]*np.minimum(al,1)[...,None],0); wsum=(al>.05).astype(np.float32); fb=f.copy(); wb=wsum.copy()
    for rad in(2,6,18):
        a_=blur(f*wsum[...,None],rad); b_=blur(wsum[...,None],rad)[...,0]; fill=a_/np.maximum(b_,1e-4)[...,None]; miss=wb<.5; fb[miss&(b_>1e-3)]=fill[miss&(b_>1e-3)]; wb=np.maximum(wb,(b_>1e-3))
    al=np.clip(al*1.25,0,1); nrm=normal_from_height(blur(dep[...,None],1)[...,0],1.2)
    return save(np.dstack([fb,al]),name+'_hair.png'),save(nrm,name+'_hair_n.png')
class Scalp:
    def __init__(s,ch,extra=None):
        b=base(); fs=[b.f[k] for k in BODY]; s.v=ch.v; polys=[tuple(f) for f in fs]; vv=[Vector(p) for p in ch.v]; 
        s.bvh=BVHTree.FromPolygons(vv,polys)
        if extra:
            ov=len(vv)
            for ob in extra:
                o=len(vv); vv+= [Vector(p.co) for p in ob.data.vertices]; polys+=[tuple(o+i for i in p.vertices) for p in ob.data.polygons]
            s.bvh2=BVHTree.FromPolygons(vv,polys)
        else: s.bvh2=s.bvh
        ids=np.unique([i for f in fs for i in f]); s.top=ch.v[ids][:,2].max(); eye=(ch.v[joint.c.get('e',[0])].mean(0) if 0 else None)
        s.ear=np.array([abs(conv(joint(ch.h.v,RIG['temporalis01.L']['head'])[None])[0][0]) if 0 else 0]); 
        el=conv(joint(ch.h.v,RIG['eye.L']['head'])[None])[0]; s.eye=el; s.r=(s.top-el[2])     # r = eye height to crown
        hd=ch.v[ids]; m=(hd[:,2]>el[2]-.01)&(hd[:,2]<s.top); s.back=hd[m][:,1].max(); s.front=hd[m][:,1].min(); s.halfw=abs(hd[(hd[:,2]>el[2]+.4*s.r)][:,0]).max(); s.cy=(s.back+s.front)/2+.1*(s.back-s.front); s.c=np.array([0,s.cy,el[2]+.22*s.r])
        # smooth normals
        s.fn=[Vector(np.cross(ch.v[f[1]]-ch.v[f[0]],ch.v[f[2]]-ch.v[f[0]])).normalized() for f in fs]; s.fs=fs
    def ang(s,p): d=p-s.c; return np.arctan2(d[...,0],-d[...,1]),np.arctan2(d[...,2],np.hypot(d[...,0],d[...,1]))
    def hairline(s,phi,low=0.0,front=0.0):  # elevation (rad) of the hairline for azimuth phi
        a=np.abs(np.degrees(phi)); T=getattr(s,'temple',0); return np.radians(np.interp(a,[0,20,36,50,62,74,86,98,112,135,180],[35+front,34+front,29+front+T*.4,19+front*.6+T,5+T*1.25,-11+T,-12+low,-16+low,-30+low,-42+low,-46+low]))
    def mask(s,p,soft=.07,**k): phi,el=s.ang(p); return smooth(el-s.hairline(phi,**k),-soft,soft)
    def near(s,p,cloth=False):
        q,n,i,d=(s.bvh2 if cloth else s.bvh).find_nearest(Vector(p)); q=np.array(q); n=np.array(n); o=p-q; sgn=1 if o@n>=0 else -1
        return q,(n if d<.004 else sgn*o/max(d,1e-6)),sgn*d
    def sample(s,n,rng,**k):
        P=[];A=[]
        for f in s.fs:
            q=s.v[f]; c=q.mean(0)
            if s.mask(c[None],soft=.02,**k)[0]>.5 and c[2]>s.eye[2]-.12: P.append(q); A.append(np.linalg.norm(np.cross(q[1]-q[0],q[2]-q[0]))*(1 if len(q)==4 else .5))
        A=np.array(A); pick=[]; tot=n*14; ii=rng.choice(len(P),tot,p=A/A.sum()); cand=[]
        for i in ii: q=P[i]; a,b=rng.random(2); cand.append((q[0]*(1-a)+q[1]*a)*(1-b)+(q[-1]*(1-a)+q[2]*a)*b if len(q)==4 else q.mean(0))
        cand=np.array(cand); out=[cand[0]]; d=np.linalg.norm(cand-cand[0],axis=1)      # farthest-point sampling = even spacing
        for _ in range(n-1): j=int(d.argmax()); out.append(cand[j]); d=np.minimum(d,np.linalg.norm(cand-cand[j],axis=1))
        return np.array(out)
def grow(sc,root,flow,length,steps,lift,vol,grav=.5,inertia=.6,curl=0,wave=(0,.08,0),free=.0,rng=None,cloth=True,clear=.004,stiff=0,flare=0,ramp=.045):
    ds=length/steps; q,n,d=sc.near(root); p=q+n*.0015; P=[p.copy()]; N=[n.copy()]; f=flow(p,n); dr=n*lift+f; dr/=np.linalg.norm(dr); 
    for k in range(1,steps+1):
        t=k/steps; q,n,d=sc.near(p,cloth); f=flow(p,n); g=np.array([0,0,-1.]); hv=vol*smooth(k*ds,0,ramp)
        nearh=np.exp(-max(d-hv,0)/.02); tang=f*nearh*(1-t*.5)+g*grav*(.35+1.4*t)*(1-stiff); 
        if curl: 
            inw=sc.c*np.array([1,1,0])+np.array([0,0,p[2]])-p; inw[1]+=.0; inw/=max(np.linalg.norm(inw),1e-6); tang=tang+inw*curl*smooth(t,.62,1.0)*2.2
        want=dr*inertia+tang/max(np.linalg.norm(tang),1e-6)*(1-inertia); 
        if d<hv*1.4: want-=n*min(0,want@n)*nearh      # do not dive into the head
        dr=want/np.linalg.norm(want); p=p+dr*ds
        for _ in range(2):
            q,n,d=sc.near(p,cloth); m=max(clear,hv*(1-.55*smooth(t,.6,1)*(1 if curl else 0)))
            if d<m: p=p+n*(m-d)*(.75 if d>clear else 1)
        if flare and p[2]<sc.c[2]+.02:      # keep the volume below the ears, where the jaw and neck fall away
            v2=np.array([p[0],p[1]-sc.cy]); rr=np.linalg.norm(v2); az=abs(np.arctan2(v2[0],-v2[1])); rm=(sc.halfw*np.interp(az,[.6,1.2,2.2,3.2],[.80,1.0,1.02,1.06])+hv*flare)*(1-(.30 if curl else 0)*smooth(t,.72,1))
            if rr<rm: v2=v2/max(rr,1e-6)*(rm-rr)*.38; p=p+np.array([v2[0],v2[1],0])
        P.append(p.copy()); N.append(n.copy())
    P=np.array(P); N=np.array(N); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]
    # outward direction: away from the head axis, not just the nearest surface, so hanging hair keeps facing out
    ax=P-np.array([0,sc.cy,0]); ax[:,2]=0; ax/=np.maximum(np.linalg.norm(ax,axis=1),1e-6)[:,None]; up=np.clip((P[:,2]-sc.c[2])/(sc.r*.8),0,1)[:,None]; O=N*up+ax*(1-up); O-=T*(O*T).sum(1)[:,None]; O/=np.maximum(np.linalg.norm(O,axis=1),1e-6)[:,None]; B=np.cross(T,O)
    A,lam,ph=wave
    if A: s=np.arange(steps+1)*ds; e=smooth(s,.04,.16); P=P+B*(A*e*np.sin(2*np.pi*s/lam+ph))[:,None]+O*(.55*A*e*np.cos(2*np.pi*s/lam+ph))[:,None]
    return P,O
def fair(P,O,rings,it=6):
    # take the corners out of a strand: relax it (ends fixed), run a spline through it, then place the rings where it bends most
    P=P.copy(); O=O.copy()
    for _ in range(it): P[1:-1]+=.5*((P[:-2]+P[2:])*.5-P[1:-1]); O[1:-1]+=.5*((O[:-2]+O[2:])*.5-O[1:-1])
    X=np.concatenate([P,O],1); X=np.vstack([2*X[0]-X[1],X,2*X[-1]-X[-2]]); m=12; out=[]
    for i in range(1,len(X)-2):
        a,b,c,d=X[i-1:i+3]; t=np.linspace(0,1,m,endpoint=False)[:,None]; out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t**2+(3*b-a-3*c+d)*t**3))
    D=np.vstack(out+[X[-2][None]]); p=D[:,:3]; e=np.diff(p,axis=0); l=np.linalg.norm(e,axis=1); u=e/np.maximum(l,1e-9)[:,None]; k=np.r_[0,np.arccos(np.clip((u[1:]*u[:-1]).sum(1),-1,1)),0]; k=(k[1:]+k[:-1])/2
    w=np.r_[0,np.cumsum(l/l.sum()+1.1*k/max(k.sum(),1e-6))]; g=np.linspace(0,w[-1],rings); s=np.r_[0,np.cumsum(l)]; idx=np.interp(g,w,np.arange(len(w)))
    q=np.stack([np.interp(idx,np.arange(len(D)),D[:,j]) for j in range(6)],1); return q[:,:3],q[:,3:],np.interp(idx,np.arange(len(D)),s/s[-1])
def cards(strands,name,mat,sc,normal_mix=.8,rings=0,it=2):  # strands: (P,O,width,column,twist)
    V=[];F=[];UV=[];FT=[];NO=[]
    for P,O,w,c,tw in strands:
        t=None; thin=rings and w<.0125
        if rings: P,O,t=fair(P,O,max(8,rings-4) if thin else rings,it)
        n=len(P); T=np.gradient(P,axis=0); T/=np.maximum(np.linalg.norm(T,axis=1),1e-9)[:,None]; O=O-T*(O*T).sum(1)[:,None]; O/=np.maximum(np.linalg.norm(O,axis=1),1e-9)[:,None]; B=np.cross(T,O); ca,sa=np.cos(tw),np.sin(tw); B2=B*ca+O*sa; O2=O*ca-B*sa
        t=np.linspace(0,1,n) if t is None else t; wd=w*np.interp(t,[0,.12,.5,.85,1],[.55,.9,1,.85,.55]); o=len(V)
        for i in range(n):
            for j,(sx,bz) in enumerate(((-.5,-.0),(.5,-.0)) if thin else ((-.5,-.13),(0,.0),(.5,-.13))):
                V.append(P[i]+B2[i]*sx*wd[i]+O2[i]*bz*wd[i]); UV.append(((c+.5+sx*.96)/8,.004+t[i]*.992)); nn=O[i]*normal_mix+O2[i]*(1-normal_mix)+B2[i]*sx*.7; NO.append(nn/np.linalg.norm(nn))
        for i in range(n-1):
            for j in((0,) if thin else (0,1)): c3=2 if thin else 3; a=o+i*c3+j; q=(a,a+1,a+c3+1,a+c3); F.append(q); FT.append(q)
    ob=mesh(name,V,F,np.array(UV),FT,mat); ob.data.normals_split_custom_set_from_vertices([tuple(x) for x in NO]); return ob
def hair_material(name,paths,rough=.6,spec=.18,nstr=.32): return material(name+'_hair',color=paths[0],normal=paths[1],nstr=nstr,rough=rough,alpha=True,double=True,spec=spec)

def calm(S,sc,lim=2.3):   # drop strands that crumple against the ear instead of lying over it
    out=[]
    for s in S:
        P=s[0]; e=np.diff(P,axis=0); e/=np.maximum(np.linalg.norm(e,axis=1),1e-9)[:,None]; bend=np.arccos(np.clip((e[1:]*e[:-1]).sum(1),-1,1)).sum(); ear=(abs(P[:,0])>sc.halfw*.93)&(abs(P[:,1]-sc.cy)<.04)&(P[:,2]<sc.eye[2]+.035)
        if not(ear.any() and bend>lim): out.append(s)
    print('strands kept',len(out),'of',len(S)); return out
