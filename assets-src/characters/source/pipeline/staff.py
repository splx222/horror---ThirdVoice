# The people of Station 09: scientist, guard, director, little Daniel
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from char import *; from wear import *; from hair import *; import glob,time
skp=lambda n:glob.glob(os.path.join(SYS,'skins',n,'*.png'))[0]
def cut(ch,part,Ltop,Lside,vol,cols,seed=1,front=0,n=(170,190,60),grey=0,w=.017,amp=.003,mess=.25,back=.35,down=0,low=0,forward=0,fringe=0,sweep=.35,sd=1.,edge=110,sideb=0.,temple=0):
    """short men's cut: hair combed from a side parting, tapered at the sides and the nape"""
    sc=Scalp(ch); sc.temple=temple; S=[]; rr=np.random.default_rng(seed); cy=sc.cy+.012
    def mk(sh):
        def flow(p,n):
            d=p-sc.c; side=1. if p[0]>part+sh else -1.; bk=smooth(p[1]-cy,-.03,.03); fr=1-bk; side*=sd; side=side*(1-fr*fringe)+(sweep+(p[0]-part)*3)*fr*fringe; f=np.array([side,back-forward*fr,-down*fr])*(1-bk)+np.array([(p[0]-part*.5)*9,1.,0])*bk
            f=f+np.array([0,sideb,-1.3])*smooth(max(abs(d[0])/sc.halfw,(p[1]-sc.cy)/(sc.back-sc.cy)),.5,1.0); f=f-n*(f@n); return f/max(np.linalg.norm(f),1e-6)
        return flow
    for L_,(cnt,vk,cs) in enumerate(((n[0],.35,[0,1,2,3]),(n[1],1.0,[0,1,2,3,4]),(n[2],1.35,[4,5,6]))):
        fl=mk((0,.01,-.01)[L_])
        for p in sc.sample(cnt,rr,front=front,low=low):
            hi=smooth(p[2],sc.eye[2]+.015,sc.top-.02); ln=(Lside+(Ltop-Lside)*hi)*rr.uniform(.8,1.12); near=np.exp(-abs(p[0]-part)/.02)*hi*(1-fringe)
            fr=fl if not mess else (lambda p_,n_,a=rr.normal(0,mess): (lambda f:f*math.cos(a)+np.cross(n_,f)*math.sin(a))(fl(p_,n_)))
            P,O=grow(sc,p,fr,ln,9,.18*hi+.12+.5*near*hi,vol*vk*(.25+.75*hi),grav=.35+.5*(1-hi),inertia=.55,wave=(amp*rr.uniform(.5,1.4),.06,rr.uniform(0,6.28)),ramp=.022+.028*hi,clear=.0028); S.append((P,O,w*rr.uniform(.8,1.25)*(.7+.3*hi),int(rr.choice(cs)),rr.uniform(-.25,.25)))
    P1=sc.sample(700,rr,front=front,low=low); P1=P1[(abs(P1[:,0]-part)<.017)&(P1[:,1]<cy+.055)]      # strands combed across the parting close it
    for i,p in enumerate(P1[:90]):
        fl=mk(.028 if i%2 else -.028); hi=smooth(p[2],sc.eye[2]+.015,sc.top-.02); P,O=grow(sc,p,fl,Ltop*rr.uniform(.75,1.0),9,.10,vol*(.35,.6,.9)[i%3],grav=.35,inertia=.5,wave=(amp,.06,rr.uniform(0,6.28)),ramp=.035,clear=.0024); S.append((P,O,w*rr.uniform(.75,1.0),int(rr.choice([0,1,2,3])),rr.uniform(-.15,.15)))
    fl=mk(.004)
    for p in sc.sample(170,rr,front=front,low=low):   # loose fine strands
        hi=smooth(p[2],sc.eye[2]+.015,sc.top-.02); P,O=grow(sc,p,fl,(Lside+(Ltop-Lside)*hi)*rr.uniform(.8,1.1),8,.2*hi+.12,vol*1.25*(.3+.7*hi),grav=.35+.5*(1-hi),inertia=.55,wave=(amp*rr.uniform(.8,1.8),.06,rr.uniform(0,6.28)),ramp=.022+.028*hi,clear=.003); S.append((P,O,rr.uniform(.005,.0085),int(rr.choice([4,5,6,7])),rr.uniform(-.25,.25)))
    if edge:      # baby hair: thin short strands soften the hairline
        fl=mk(0); P0=sc.sample(edge*7,rr,front=front-3,low=low); e_=sc.mask(P0,soft=.13,front=front-3,low=low); P0=P0[(e_<.93)][:edge*2]
        for p in P0:
            ln=(Lside*.75 if p[2]<sc.eye[2]+.05 else min(Ltop,.055)*.75)*rr.uniform(.6,1.1); P,O=grow(sc,p,fl,ln,7,.12,vol*.35,grav=.45,inertia=.55,ramp=.02,clear=.0014); S.append((P,O,rr.uniform(.006,.010),int(rr.choice([5,6,7])),rr.uniform(-.2,.2)))
    paths=atlas(ch.n,*cols,seed=seed+20,grey=grey); S=calm(S,sc); ob=cards(S,ch.n+'_hair',hair_material(ch.n,paths),sc,rings=10); ch.parts['hair']=ob; ch.pw=getattr(ch,'pw',{}); ch.pw['hair']={'head':np.ones(len(ob.data.vertices))}; return sc
def moustache(ch,cols=None,seed=4,L=.0125,half=.031,n=190):
    b=base(); m=conv(joint(ch.h.v,RIG['oris05']['head'])[None])[0]; bvh=BVHTree.FromPolygons([Vector(p) for p in ch.v],[tuple(b.f[k]) for k in BODY]); rr=np.random.default_rng(seed); S=[]
    for i in range(n):
        x=half*np.sign(rr.uniform(-1,1))*rr.random()**.85; k=abs(x)/half; u=rr.random(); z=m[2]+.0095-.0065*k**2+u*.0085*(1-.75*k**1.5); d=np.array([np.sign(x)*(.25+.55*k)+x*4,0,-1.0]); d/=np.linalg.norm(d); ln=L*rr.uniform(.7,1.1)*(1-.25*k); P=[];O=[]
        for t in np.linspace(0,1,5):
            p=np.array([x,0,z])+d*t*ln; q=bvh.ray_cast(Vector((p[0],-.5,p[2])),Vector((0,1,0)),1)
            if q[0] is None: break
            h=np.array(q[0]); P.append(h); O.append(np.array(q[1]))
        if len(P)<5: continue
        P=np.array(P); P[:,1]=np.minimum(P[:,1],P[0,1]+.002)-(.0006+.0024*np.sin(np.pi*np.linspace(.1,.85,5)))*rr.uniform(.6,1.2); O=np.array(O)*.4+np.array([0,-1,0])*.6; O/=np.linalg.norm(O,axis=1)[:,None]; S.append((P,O,rr.uniform(.0028,.0048),int(rr.choice([2,3,4,5,6])),rr.uniform(-.25,.25)))
    ob=cards(S,ch.n+'_stache',bpy.data.materials[ch.n+'_hair'],None); ch.parts['stache']=ob; ch.pw['stache']={'head':np.ones(len(ob.data.vertices))}
def tube(P,r,ns=6,closed=False):
    P=np.array(P,float); n=len(P); V=[];F=[]
    for i in range(n):
        t=(P[(i+1)%n]-P[i-1]) if closed else P[min(i+1,n-1)]-P[max(i-1,0)]; t/=np.linalg.norm(t); a=np.cross(t,[0,.3,1.]); a/=np.linalg.norm(a); b=np.cross(t,a)
        V+=[P[i]+r*(a*np.cos(q)+b*np.sin(q)) for q in np.linspace(0,2*np.pi,ns,endpoint=False)]
    for i in range(n if closed else n-1):
        for j in range(ns): F.append((i*ns+j,i*ns+(j+1)%ns,((i+1)%n)*ns+(j+1)%ns,((i+1)%n)*ns+j))
    return V,F
def glasses(ch,col=(.10,.085,.07),metal=.6):
    e=conv(joint(ch.h.v,RIG['eye.L']['head'])[None])[0]; b=base(); bvh=BVHTree.FromPolygons([Vector(p) for p in ch.v],[tuple(b.f[k]) for k in BODY]); V=[];F=[];LV=[];LF=[]
    br=bvh.ray_cast(Vector((0,-.5,e[2]+.002)),Vector((0,1,0)),1)[0]; y0=min(br[1]-.004,e[1]-.026)
    def add(v,f,A,B): o=len(A); A+=list(v); B+=[tuple(o+i for i in q) for q in f]
    ear=max(abs(ch.v[[i for k in BODY for i in b.f[k]]][:,0][abs(ch.v[[i for k in BODY for i in b.f[k]]][:,2]-e[2])<.02])) if 0 else None
    for s_ in(1,-1):
        c=np.array([s_*max(abs(e[0]),.031),y0,e[2]-.004]); th=np.linspace(0,2*np.pi,28,endpoint=False); rx,rz=.0265,.0215; x=np.sign(np.cos(th))*np.abs(np.cos(th))**.78*rx; z=np.sign(np.sin(th))*np.abs(np.sin(th))**.78*rz; z=np.where(z>0,z*.92,z); P=np.stack([c[0]+x,c[1]+.010*(np.abs(c[0]+x)/.06)**2,c[2]+z],1); add(*tube(P,.0016,6,True),V,F)
        o=len(LV); LV+=[tuple(c+np.array([0,.003,0]))]+[tuple(p) for p in P]; LF+=[(o,o+1+i,o+1+(i+1)%28) for i in range(28)]
        hinge=np.array([s_*(abs(c[0])+rx),y0+.010*((abs(c[0])+rx)/.06)**2,c[2]+.010]); tpl=[hinge]
        for t in np.linspace(.15,1,7):
            y=hinge[1]+t*.105; q=bvh.ray_cast(Vector((s_*.3,y,hinge[2]+.002)),Vector((-s_,0,0)),.3); xx=(abs(q[0][0]) if q[0] is not None else .07)+.003; tpl.append(np.array([s_*max(min(xx,.088),abs(hinge[0])*.98),y,hinge[2]-.001*t]))
        tpl.append(tpl[-1]+np.array([0,.012,-.014])); add(*tube(tpl,.0015,6),V,F)
    add(*tube([(-.0085,y0+.001,e[2]+.004),(-.004,y0-.0015,e[2]+.008),(.004,y0-.0015,e[2]+.008),(.0085,y0+.001,e[2]+.004)],.0015,6),V,F)
    m=material(ch.n+'_frame',color=col,rough=.3,metal=metal); ob=mesh(ch.n+'_frame',V,F,None,None,m); ch.parts['frame']=ob; ch.pw['frame']={'head':np.ones(len(V))}
    g=material(ch.n+'_lens',color=(.75,.82,.80),rough=.03,double=True); g.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.13; lo=mesh(ch.n+'_lens',LV,LF,None,None,g); ch.parts['lens']=lo; ch.pw['lens']={'head':np.ones(len(LV))}
@cached
def weave(name,col,n=512,seed=1):
    a=np.array(col)[None,None]*(.90+.14*noise(n,4,seed,4)+.05*(noise(n,160,seed+1,2)-.5))[...,None]; h=noise(n,160,seed+1,2); return save(np.clip(a,0,1),name+'_weave.png'),save(normal_from_height(h,.5),name+'_weave_n.png')
def coat_tail(ch,part,mat,length=.40,rings=11,folds=9,flare=.10,amp=.010,seed=2):
    """lengthen a jacket into a lab coat: the hem edge is drawn down to the knees with hanging folds"""
    ob=ch.parts[part]; me=ob.data; cnt={}
    for p in me.polygons:
        for k in p.edge_keys: cnt[k]=cnt.get(k,0)+1
    v=get_co(ob); bd=[k for k,c in cnt.items() if c==1]; zlo=v[:,2].min(); hem=[k for k in bd if max(v[k[0],2],v[k[1],2])<zlo+.10 and max(abs(v[k[0],0]),abs(v[k[1],0]))<.34]; ids=sorted(set(i for k in hem for i in k)); mp={i:n for n,i in enumerate(ids)}; V=[];F=[];UV=[]; c0=v[ids].mean(0); rg=np.random.default_rng(seed); H0=v[ids]; ph=np.arctan2(H0[:,0]-c0[0],-(H0[:,1]-c0[1])); zt=zlo-length
    f=np.sin(ph*folds+.8*np.sin(ph*2+1))*.6+np.sin(ph*(folds*2-5)+2)*.4
    for r in range(rings+1):
        t=r/rings; d=(H0-c0)*np.array([1,1,0]); L=np.linalg.norm(d,axis=1)[:,None]; o=d/np.maximum(L,1e-6); P=H0+d*flare*t+o*(amp*f*t**.8)[:,None]; P[:,2]=H0[:,2]*(1-t)+(zt+.012*np.sin(ph*2+.5)*t)*t; V+=list(P); UV+=[(ph[i]/np.pi*2.2,(P[i,2])*3.0) for i in range(len(ids))]
    n=len(ids)
    fd={}
    for p in me.polygons:
        q=list(p.vertices)
        for a in range(len(q)): fd[(q[a],q[(a+1)%len(q)])]=1
    for a,b in hem:
        a,b=(b,a) if (a,b) in fd else (a,b); a,b=mp[a],mp[b]
        for r in range(rings): F.append((r*n+a,r*n+b,(r+1)*n+b,(r+1)*n+a))
    FT=[]; uv=[]
    for q in F:
        u=[UV[i] for i in q]; m0=u[0][0]; u=[(x[0]+(4.4 if x[0]-m0<-2 else -4.4 if x[0]-m0>2 else 0),x[1]) for x in u]; FT.append(list(range(len(uv),len(uv)+4))); uv+=u
    t=mesh(ch.n+'_tail',V,F,np.array(uv),FT,mat); ch.parts['tail']=t; vv=np.array(V); c,idc=ch.keys[part]; Wb=clo_weights(weights(len(ch.h.v)),c); wb={k:a[idc][ids] for k,a in Wb.items()}; w={}; s_=smooth(vv[:,0],-.09,.09); tt=np.repeat(np.arange(rings+1)/rings,n); lg=.62*smooth(tt,0,.8)
    for k,a in wb.items(): w[k]=np.tile(a,rings+1)*(1-lg)
    w['upperleg01.L']=w.get('upperleg01.L',0)+lg*s_; w['upperleg01.R']=w.get('upperleg01.R',0)+lg*(1-s_); ch.pw['tail']=w; return t
def person(name,macro,face,skins,wrinkle,wamt,tone=(.95,.91,.87),eye=('brown_eye',(.8,.8,.8)),brow=('eyebrow012',(.16,.11,.07)),shadow=.8,stubble=0,lips=.4):
    h=Human(macro,face); c=Char(name,h); c.pw={}; sk=sum(resize(load(p),2048)*k for p,k in skins); V=c.v; e=conv(joint(h.v,RIG['eye.L']['head'])[None])[0]; L=[]; f=V[:,1]<e[1]+.03
    for s_ in(1,-1): x=e[0]*s_; L+=[(f*spot(V,(x,e[1]-.01,e[2]+.003),(.018,.04,.011)),(.84*shadow**.5,.75*shadow**.5,.72*shadow**.5)),(f*spot(V,(x-.003*s_,e[1]-.01,e[2]-.017),(.017,.04,.008)),(shadow,shadow*.90,shadow*.90))]
    if stubble: m=conv(joint(h.v,RIG['oris05']['head'])[None])[0]; g=f*np.clip(spot(V,(0,m[1]+.02,m[2]-.02),(.062,.09,.045)),0,1)*(1-spot(V,(0,m[1],m[2]),(.022,.03,.008))); L.append((np.clip(g*1.3,0,1),(1-.34*stubble,1-.30*stubble,1-.25*stubble)))
    m0=conv(joint(h.v,RIG['oris05']['head'])[None])[0]; w_,_=body_map((f*np.clip(1.5*spot(V,(0,m0[1]+.01,m0[2]+.022),(.026,.05,.015)),0,1))[:,None],1024); w_=resize(w_,2048); l0=lum(sk)[...,None]; ex=np.clip((sk[...,0:1]-sk[...,1:2])/np.maximum(l0,.05)-.42,0,1); cap_=np.clip(ex*6,0,1)*w_; sk[...,:3]=sk[...,:3]*(1-cap_)+(l0*1.12*np.array([1.18,.92,.80]))*cap_
    sk=calm_red(c,paint(c,sk,L),.40); lm=lip_mask(sk)[...,None]; sk[...,:3]*=1-lm*lips+lm*lips*np.array([.86,.66,.64]); sk[...,:3]*=np.array(tone); c.sk=sk; c.sn=skin_normal(name,wrinkle,wamt); c.eye=eye; c.brow=brow; return c
def dress(c,sc,dele,haircol,rough=.5,front=0,low=0,cap=.96):
    c.sk=scalp_tone(c,sc,c.sk,front-9)
    m=cap_mask(c,sc,.08,front=front,low=low); m=np.clip(m*1.25,0,1); c.sk[...,:3]=c.sk[...,:3]*(1-m*cap)+np.array(haircol)*.62*m*cap
    c.add_body(material(c.n+'_skin',color=save(c.sk,c.n+'_skin.png'),normal=c.sn,nstr=.6,rough=rough,sss=.10),dele); eyes(c,*c.eye); brows(c,*c.brow); lashes(c,'eyelashes01'); teeth(c)
def neck_only(c,dele): nz=conv(joint(c.h.v,RIG['neck01']['head'])[None])[0][2]; return {i for i in dele if c.v[i,2]<nz}
MID=skp('middleage_caucasian_male'); OLD=skp('old_caucasian_male'); YNG=skp('young_caucasian_male')
SUIT=lambda:clo(pack('suits01','clothes/toigo_male_suit_tie_and_jacket'))
def scientist():
    c=person('sci',dict(gender=1,age=.68,muscle=.38,weight=.46,height=.55,proportions=.5),{'head-oval':.4,'head-scale-vert':.2,'forehead-scale-vert':-.1,'nose-hump':.4,'nose-scale-vert':.2,'nose-scale-horiz':-.15,'mouth-scale-horiz':.1,'*-eye-bag-incr':.7,'*-eye-eyefold-down':.5,'*-cheek-inner-decr':.4,'mouth-laugh-lines-in':.6,'chin-width':-.25,'neck-scale-horiz':-.2,'eye-*-closure':.08,'mouth-angles-down':.2,'*-hand-fingers-distance-decr':.8,'measure-shoulder-dist-decr':.3},[(MID,.8),(OLD,.2)],OLD,.75,eye=('blue_eye',(.6,.6,.62)),brow=('eyebrow012',(.22,.17,.13)),shadow=.74,stubble=.35)
    s=SUIT(); wh=(.80,.80,.765); c.add_clo('coat',s,material('sci_coat',color=recolor(s.tex(),'sci_coat.png',wh,.16,size=2048,seed=4,noise_amt=.06),normal=fabric('sci',3,4,.9),nstr=.55,rough=.9,double=True,spec=.2),isl(s,(4680,3045,3114))); slim(c,'coat',.90); split_mat(c,'coat',material('sci_button',color=(.42,.38,.31),rough=.35)); hz=conv(joint(c.h.v,RIG['upperleg01.L']['head'])[None])[0][2]; kz=conv(joint(c.h.v,RIG['lowerleg01.L']['head'])[None])[0][2]; lengthen(c,'coat',hz+.13,kz-.02)
    c.add_clo('shirt',s,material('sci_shirt',color=recolor(s.tex(),'sci_shirt.png',(.60,.66,.74),.6,size=1024),rough=.85,double=True),isl(s,(2762,))); c.add_clo('tie',s,material('sci_tie',color=recolor(s.tex(),'sci_tie.png',(.23,.10,.09),.55,size=1024),rough=.6,double=True),isl(s,(2183,1972))); c.add_clo('trousers',s,material('sci_trousers',color=recolor(s.tex(),'sci_trousers.png',(.20,.185,.165),.8,size=1024),rough=.9),isl(s,(763,)))
    nk=conv(joint(c.h.v,RIG['neck01']['head'])[None])[0]; z=nk[2]-.245; pw_,ph_=.105,.120
    decal(c,'pocket','coat',(.112,-.3,z),pw_,ph_,material('sci_pocket',color=pocket_tex('sci_pocket',wh),normal=fabric('sci',3,4,.9),nstr=.3,rough=.9,spec=.2,double=True),off=.0035,nx=10,ny=8)
    decal(c,'idcard','coat',(.118,-.3,z-.002),.050,.074,material('sci_id',color=id_tex('sci_id'),rough=.25),off=.0075,nx=4,ny=5)
    pv=get_co(c.parts['pocket']); top=pv[pv[:,2]>pv[:,2].max()-.012]; wp={k:np.repeat(a[:1],1) for k,a in c.pw['pocket'].items()}
    for i,(dx,col) in enumerate(((-.030,(.03,.05,.16)),(-.018,(.32,.03,.03)))):
        q=top[np.argmin(abs(top[:,0]-(.112+dx)))]+np.array([0,-.001,0]); V,F=tube([q+np.array([0,.002,-.03]),q+np.array([0,-.001,.0]),q+np.array([.001,-.002,.028]),q+np.array([.001,-.002,.031])],.0042,8); n0=len(V); V2,F2=tube([q+np.array([0,-.006,-.022]),q+np.array([.001,-.007,.022])],.0011,5); V+=V2; F+=[tuple(j+n0 for j in f) for f in F2]; F.append(tuple(range(24,32))); o=mesh('sci_pen%d'%i,V,F,None,None,material('sci_pen%d'%i,color=col,rough=.25)); c.parts['pen%d'%i]=o; j=int(np.argmin(((pv-q)**2).sum(1))); c.pw['pen%d'%i]={k:np.full(len(V),a[j]) for k,a in c.pw['pocket'].items()}
    sh=clo(os.path.join(SYS,'clothes/shoes04')); c.add_clo('shoes',sh,material('sci_shoes',color=recolor(sh.tex(),'sci_shoes.png',(.13,.085,.055),1,size=1024),normal=sh.tex('normalmapTexture'),rough=.45))
    sc=cut(c,.028,.085,.035,.012,((.20,.15,.115),(.27,.20,.15),(.38,.31,.25)),seed=3,front=-6,temple=-7,grey=.16,amp=.003,mess=.2); glasses(c); dress(c,sc,neck_only(c,set(s.dele)|set(sh.dele)),(.17,.125,.095),front=-5); return c,dict(extra={'neck01':[((1,0,0),4)],'head':[((1,0,0),3),((0,1,0),-3)],'spine01':[((1,0,0),4)]}),{'coat':10,'shirt':4,'trousers':5},['coat','shirt']
@cached
def uniform(src,out,shirt,pants,split): # shirt above / trousers below, by hue of the source (the shirt is bluer and lighter)
    a=resize(load(src),2048); l=lum(a); d=np.clip(l/.38,.1,2.2); b=blur((a[...,2]-a[...,0])[...,None],6)[...,0]; m=smooth(b,.07,.13)[...,None]; dp=np.clip(l/.33,.1,2.2); return save(np.dstack([np.array(shirt)*d[...,None]*m+np.array(pants)*dp[...,None]*(1-m),a[...,3:4]]),out)
@cached
def badge_tex(name,lines,fg,bg,w=256,h=96,rim=True):
    import subprocess
    p=os.path.join(TEX,name+'.png'); code="import sys,json;from PIL import Image,ImageDraw,ImageFont;p,l,fg,bg,w,h,r=json.loads(sys.argv[1]);S=4;im=Image.new('RGB',(w*S,h*S),tuple(bg));d=ImageDraw.Draw(im)\nif r: d.rectangle([3*S,3*S,w*S-3*S,h*S-3*S],outline=tuple(fg),width=3*S)\nn=len(l);y=h*S*(.5-.5*sum(t[1] for t in l)/h)\nfor t,s in l:\n f=ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf',int(s*S*.82));b=d.textbbox((0,0),t,font=f);d.text((w*S/2-(b[2]+b[0])/2,y),t,font=f,fill=tuple(fg));y+=s*S\nim.resize((w,h),Image.LANCZOS).save(p)"
    subprocess.run(['python','-c',code,json.dumps([p,lines,fg,bg,w,h,rim])],check=True); return p
@cached
def pocket_tex(name,col,n=256):
    a=np.ones((n,n,1))*np.array(col)[None,None]*(.95+.08*noise(n,5,6,4)[...,None]); y,x=np.mgrid[0:n,0:n]/n; st=((abs(x-.055)<.006)|(abs(x-.945)<.006)|(abs(y-.05)<.006)|(abs(y-.90)<.005))&(((x+y)*46%1)<.62); ed=np.minimum(np.minimum(x,1-x),np.minimum(y,1-y)); a*=(1-.20*(st[...,None]))*(1-.30*np.exp(-ed/.012))[...,None]; return save(np.clip(a,0,1),name+'.png')
@cached
def id_tex(name):
    import subprocess
    p=os.path.join(TEX,name+'.png'); code="import sys;from PIL import Image,ImageDraw,ImageFont;p=sys.argv[1];W,H=400,592;im=Image.new('RGB',(W,H),(222,216,198));d=ImageDraw.Draw(im);f=lambda s:ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf',s);d.rectangle([0,0,W,110],fill=(28,58,52));d.text((W/2,56),'STATION 09',font=f(52),fill=(230,224,205),anchor='mm');d.rectangle([110,140,290,360],fill=(120,128,128));d.ellipse([160,168,240,270],fill=(196,160,138));d.pieslice([155,158,245,250],180,360,fill=(62,46,36));d.rectangle([125,290,275,360],fill=(225,225,220));d.ellipse([125,262,275,350],fill=(225,225,220));d.text((W/2,410),'RESEARCH STAFF',font=f(34),fill=(40,40,40),anchor='mm');d.text((W/2,462),'LEVEL 3',font=f(40),fill=(140,30,26),anchor='mm');[d.rectangle([60+i*14,505,60+i*14+(4+(i*7)%7),560],fill=(30,30,30)) for i in range(20)];im.resize((200,296),Image.LANCZOS).save(p)"
    subprocess.run(['python','-c',code,p],check=True); return p
def decal(c,key,on,center,w,h,mat,rot=0,off=.0022,nrm=(0,-1,0),up=(0,0,1),nx=8,ny=4):  # curved patch lying on a garment
    ob=c.parts[on]; v=get_co(ob); bvh=BVHTree.FromPolygons([Vector(p) for p in v],[tuple(p.vertices) for p in ob.data.polygons]); N=np.array(nrm,float); N/=np.linalg.norm(N); U=np.array(up,float); U-=N*(U@N); U/=np.linalg.norm(U); S=np.cross(U,N); V=[];F=[];UV=[];src=[]
    for j in range(ny+1):
        for i in range(nx+1):
            p=np.array(center)+S*((i/nx-.5)*w)+U*((j/ny-.5)*h); q=bvh.ray_cast(Vector(p+N*.12),Vector(-N),.4); hit=np.array(q[0]) if q[0] is not None else p; V.append(hit+N*off); UV.append((i/nx,j/ny)); src.append(int(np.argmin(np.linalg.norm(v-hit,axis=1))))
    for j in range(ny):
        for i in range(nx): a=j*(nx+1)+i; F.append((a,a+1,a+nx+2,a+nx+1))
    o=mesh(c.n+'_'+key,V,F,np.array(UV),F,mat); c.parts[key]=o; cl,ids=c.keys[on]; Wb=clo_weights(weights(len(c.h.v)),cl); near=ids[src]; c.pw[key]={k:a[near] for k,a in Wb.items()}; return o
def guard():
    c=person('guard',dict(gender=1,age=.60,muscle=.60,weight=.66,height=.62,proportions=.5),{'head-square':.45,'head-scale-horiz':.15,'chin-width':.35,'chin-jaw-drop-incr':.2,'nose-scale-horiz':.25,'nose-volume':.25,'mouth-scale-horiz':.15,'*-eye-eyefold-down':.4,'*-eye-bag-incr':.4,'neck-scale-horiz':.15,'neck-double-incr':.3,'*-cheek-volume-incr':.2,'eyebrows-trans-down':.15,'forehead-scale-vert':-.35,'mouth-laugh-lines-in':.55,'*-hand-fingers-distance-decr':.8},[(MID,1.0)],OLD,.45,tone=(.94,.86,.80),eye=('brown_eye',(.85,.85,.85)),brow=('eyebrow009' if 0 else 'eyebrow001',(.10,.07,.05)),shadow=.82,stubble=.7)
    s=clo(os.path.join(SYS,'clothes/male_casualsuit01')); t=uniform(s.tex(),'guard_uniform.png',(.33,.40,.44),(.085,.095,.115),0); c.add_clo('uniform',s,material('guard_uniform',color=t,normal=s.tex('normalmapTexture'),rough=.85,double=True,spec=.2))
    sh=clo(os.path.join(SYS,'clothes/shoes03')); c.add_clo('shoes',sh,material('guard_shoes',color=recolor(sh.tex(),'guard_shoes.png',(.045,.043,.043),1,size=1024),rough=.35))
    nk=conv(joint(c.h.v,RIG['neck01']['head'])[None])[0]; z=nk[2]-.155; y=-.3
    decal(c,'name','uniform',(-.085,y,z),.062,.017,material('guard_name',color=badge_tex('guard_name2',[['SECURITY',50]],[225,215,190],[20,22,26],256,72),rough=.4),ny=2); 
    decal(c,'badge','uniform',(.088,y,z+.010),.044,.055,material('guard_badge',color=badge_tex('guard_badge',[['STATION',30],['09',66],['SECURITY',26]],[60,48,20],[196,164,92],160,200),rough=.5,metal=.35),off=.0042)
    a0=conv(joint(c.h.v,RIG['upperarm01.L']['head'])[None])[0]; a1=conv(joint(c.h.v,RIG['lowerarm01.L']['head'])[None])[0]; ax=(a1-a0)/np.linalg.norm(a1-a0)
    for s_,k in((1,'patchL'),(-1,'patchR')): m=np.array([s_,1,1]); X=ax*m; out=np.array([s_*.55,-.35,.75]); out-=X*(out@X); decal(c,k,'uniform',(a0+(a1-a0)*.40)*m,.066,.072,bpy.data.materials.get('guard_patch') or material('guard_patch',color=badge_tex('guard_patch',[['STATION 09',34],['SECURITY',36],['1979',26]],[214,178,92],[24,32,48],220,240),rough=.9),nrm=tuple(out),up=tuple(-X),off=.0018)
    sc=cut(c,-.03,.052,.020,.007,((.06,.045,.035),(.13,.095,.07),(.19,.145,.11)),seed=7,front=-10,amp=.002,mess=.20,w=.0125,sd=.55,back=.9,sideb=.9,n=(210,240,80),low=2,temple=-15); moustache(c); dress(c,sc,neck_only(c,set(s.dele)|set(sh.dele)),(.10,.075,.055),front=-10); return c,dict(arm=35,extra={'head':[((1,0,0),-1),((0,1,0),2)]}),{'uniform':8},['uniform']
def director():
    c=person('director',dict(gender=1,age=.90,muscle=.42,weight=.62,height=.50,proportions=.45),{'head-rectangular':.35,'forehead-scale-vert':-.25,'nose-scale-vert':.25,'nose-point-down':.3,'nose-volume':.2,'*-eye-bag-incr':.9,'*-eye-eyefold-down':.8,'mouth-laugh-lines-in':1.0,'mouth-angles-down':.5,'mouth-lowerlip-volume':-.3,'neck-double-incr':.6,'*-cheek-trans-down':.3,'eyebrows-trans-down':.35,'*-ear-scale-incr':.35,'eye-*-closure':.1,'*-hand-fingers-distance-decr':.8},[(OLD,.75),(MID,.25)],OLD,1.0,tone=(.94,.88,.84),eye=('grey_eye',(.55,.56,.55)),brow=('eyebrow001',(.34,.31,.28)),shadow=.72,stubble=.25)
    s=SUIT(); br=(.30,.225,.15); c.add_clo('jacket',s,material('director_jacket',color=recolor(s.tex(),'director_jacket.png',br,.62,size=2048,seed=8),normal=fabric('director',5,4,.8,.6,200),nstr=.5,rough=.92,double=True,spec=.15),isl(s,(4680,3045,3114))); slim(c,'jacket',.92); c.add_clo('trousers',s,material('director_trousers',color=recolor(s.tex(),'director_trousers.png',tuple(np.array(br)*.88),.55,size=2048,seed=9),normal=fabric('director',5,4,.8,.6,200),nstr=.5,rough=.92,spec=.15),isl(s,(763,)))
    c.add_clo('shirt',s,material('director_shirt',color=recolor(s.tex(),'director_shirt.png',(.74,.71,.62),.7,size=1024),rough=.85,double=True),isl(s,(2762,))); c.add_clo('tie',s,material('director_tie',color=recolor(s.tex(),'director_tie.png',(.10,.12,.105),.6,size=1024),rough=.6,double=True),isl(s,(2183,1972)))
    sh=clo(os.path.join(SYS,'clothes/shoes04')); c.add_clo('shoes',sh,material('director_shoes',color=recolor(sh.tex(),'director_shoes.png',(.10,.06,.04),1,size=1024),normal=sh.tex('normalmapTexture'),rough=.4))
    sc=cut(c,.030,.085,.034,.008,((.36,.35,.33),(.55,.54,.52),(.70,.69,.67)),seed=12,front=-3,temple=-9,grey=.3,amp=.002,mess=.16,w=.0135,n=(200,220,80),sd=.35,back=1.1,sideb=1.0); dress(c,sc,neck_only(c,set(s.dele)|set(sh.dele)),(.52,.49,.46),front=-3,cap=.9); return c,dict(extra={'spine01':[((1,0,0),7)],'neck01':[((1,0,0),7)],'head':[((1,0,0),2)]}),{'jacket':10,'shirt':4,'trousers':5},['jacket','shirt']
def boy():
    c=person('boy',dict(gender=1,age=.226,muscle=.45,weight=.40,height=.50,proportions=.5),{'head-round':.15,'head-scale-horiz':.30,'head-scale-vert':.22,'head-scale-depth':.25,'measure-shoulder-dist-decr':.9,'*-eye-scale':.25,'*-eye-eyefold-down':.15,'nose-scale-vert':-.1,'nose-point-up':.25,'mouth-lowerlip-volume':.2,'mouth-cupidsbow':.3,'eyebrows-*-inner-up':.28,'*-cheek-volume-incr':.15,'neck-scale-horiz':-.2,'mouth-depression':.10,'*-hand-fingers-distance-decr':.7},[(YNG,.75),(glob.glob(pack('skins02','skins/toigo_light_skin_male_freckles/*.png'))[0],.25)],YNG,.10,tone=(.97,.92,.885),eye=('brown_eye',(.66,.64,.60),(.80,.78,.76),.85),brow=('eyebrow012',(.25,.16,.10)),shadow=.88)
    s=clo(os.path.join(SYS,'clothes/male_casualsuit04')); d=s.dir; ts=isl(s,(442,)); jn=isl(s,(1456,)); ao=os.path.join(d,'male_casualsuit04_ao.png')
    c.add_clo('tshirt',s,material('boy_tshirt',color=recolor(ao,'boy_tshirt.png',(.098,.112,.178),1.0,size=2048,seed=3,gamma=1.3,noise_amt=.16),normal=fabric('tee',9,4,1.0,.5,220),nstr=.7,rough=.95,double=True,spec=.15),ts); slim(c,'tshirt',.93,('upperarm01',)); c.add_clo('jeans',s,material('boy_jeans',color=recolor(s.tex(),'boy_jeans.png',(.20,.25,.33),.8,size=2048,seed=4),normal=s.tex('normalmapTexture'),rough=.9,double=True,spec=.15),jn)
    sh=clo(os.path.join(SYS,'clothes/shoes06')); c.add_clo('shoes',sh,material('boy_shoes',color=recolor(sh.tex(),'boy_shoes.png',(.17,.16,.16),.9,keep=.12,size=1024),rough=.7))
    sc=cut(c,-.02,.075,.045,.014,((.25,.16,.10),(.33,.215,.135),(.45,.31,.20)),seed=15,front=-6,amp=.006,mess=.45,w=.016,back=.05,forward=1.0,down=.5,fringe=1.0,sweep=.30,n=(170,230,90)); dress(c,sc,neck_only(c,set(s.dele)|set(sh.dele)),(.22,.14,.09),front=-6,rough=.48); return c,dict(arm=36,elbow=7,extra={'head':[((1,0,0),2),((0,1,0),4)]}),{'tshirt':5,'jeans':4},['tshirt']
def daniel():
    c=person('daniel',dict(gender=1,age=.47,muscle=.46,weight=.36,height=.56,proportions=.55),{'head-oval':.35,'head-scale-vert':.05,'*-eye-scale':.20,'*-eye-eyefold-down':.25,'*-eye-bag-incr':.3,'nose-point-up':.12,'nose-scale-horiz':-.12,'nose-volume':-.1,'mouth-lowerlip-volume':.2,'mouth-cupidsbow':.3,'eyebrows-*-inner-up':.22,'*-cheek-inner-decr':.35,'*-cheek-bones-incr':.2,'chin-width':-.2,'forehead-scale-vert':-.2,'neck-scale-horiz':-.25,'measure-shoulder-dist-decr':.3,'*-hand-fingers-distance-decr':.8},[(YNG,.8),(MID,.2)],MID,.30,tone=(.95,.90,.86),eye=('brown_eye',(.66,.64,.60),(.80,.78,.76),.85),brow=('eyebrow012',(.19,.125,.08)),shadow=.76,stubble=.18)
    s=clo(os.path.join(SYS,'clothes/male_casualsuit05')); jn=s.tex('normalmapTexture'); c.add_clo('jacket',s,material('daniel_jacket',color=recolor(s.tex(),'daniel_jacket2.png',DJ,1.05,size=2048,seed=13),normal=jn,rough=.85,double=True,spec=.25),isl(s,(917,1350))); c.add_clo('shirt',s,material('daniel_shirt',color=recolor(os.path.join(s.dir,'male_casualsuit05_ao.png'),'daniel_shirt2.png',(.085,.095,.115),.6,size=1024),normal=fabric('tee',9,4,1.0,.5,220),nstr=.6,rough=.95,double=True),isl(s,(1630,))); c.add_clo('jeans',s,material('daniel_jeans',color=recolor(s.tex(),'daniel_jeans.png',(.13,.155,.20),.75,size=2048,seed=14),normal=jn,rough=.9,spec=.2),isl(s,(2564,)))
    sh=clo(os.path.join(SYS,'clothes/shoes01')); c.add_clo('shoes',sh,material('daniel_shoes',color=recolor(sh.tex(),'daniel_shoes.png',(.16,.11,.07),1,size=1024),normal=sh.tex('normalmapTexture'),rough=.6))
    sc=cut(c,-.02,.090,.050,.015,((.215,.135,.085),(.29,.185,.115),(.40,.27,.175)),seed=21,front=-6,amp=.006,mess=.38,w=.017,back=.05,forward=.8,down=.4,fringe=.75,sweep=.6,n=(170,220,80)); dress(c,sc,neck_only(c,set(s.dele)|set(sh.dele)),(.20,.125,.08),front=-6,rough=.48); return c,dict(extra={'head':[((1,0,0),2)]}),{'jacket':12,'jeans':5,'shirt':4},['jacket','shirt']
DJ=(.27,.215,.15)
def post(n,c):
    J=lambda b:np.array(c.rig.data.bones[b].head_local)
    if n=='boy':
        zs,zh=J('upperarm01.L')[2],J('spine05')[2]; drape(c,'tshirt',lambda v:np.maximum(smooth(v[:,2],zs-.035,zs+.015),0),frames=30,grow_=.075,sub=1,bend=.12,colliders=('jeans',)); rescale(c,1.30/c_top(c))
    if n=='scientist':
        zw=J('spine05')[2]; hem=np.percentile(get_co(c.parts['coat'])[:,2],1); under(c,'trousers',hem+.03,.84); zc=J('lowerarm01.L')[2]; ax=abs(J('lowerarm01.L')[0])
        drape(c,'coat',lambda v:np.maximum(smooth(v[:,2],zw+.03,zw+.13),smooth(np.abs(v[:,0]),ax-.075,ax-.055)*(v[:,2]>zw-.22)),frames=24,grow_=.02,sub=0,bend=.5,colliders=('trousers',))
def c_top(c): return get_co(c.parts['body'])[:,2].max()
if __name__=='__main__':
    n=sys.argv[sys.argv.index('--')+1]; s=reset(); t0=time.time(); c,pz,mu,tk=globals()[n](); P=relaxed(c,**pz); finalize(c,P,EXPR,mush=mu); post(n,c); tuck(c,tk); print(n,{k:len(o.data.polygons) for k,o in c.parts.items()}); savechar(c,n); print('t',round(time.time()-t0,1),'top',c.rig['top'])
