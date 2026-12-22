# The Echo, final form: a body made of recorded people. Faces press out of the skin, and sound ripples stand in the flesh.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from char import *; from wear import *; from hair import *; import glob,time
MACRO=dict(gender=1,age=.62,muscle=.52,weight=.10,height=.55,proportions=.35)
FACE={'head-scale-vert':.7,'head-scale-horiz':-.45,'head-oval':.4,'forehead-temple-decr':1.0,'*-cheek-volume-decr':1.0,'*-cheek-inner-decr':1.0,'*-cheek-bones-incr':1.0,'*-eye-scale':-.2,'*-eye-trans-out':.6,'*-eye-eyefold-concave':1.0,'*-eye-push1-in':.8,
 'nose-scale-horiz':-.4,'nose-volume':-.7,'nose-scale-depth':-.8,'mouth-scale-horiz':1.0,'mouth-lowerlip-volume':-1.0,'mouth-upperlip-volume':-1.0,'mouth-lowerlip-height':-.8,'mouth-upperlip-height':-.8,'chin-height':.6,'chin-bones-incr':.6,
 'neck-scale-vert':1.0,'neck-scale-horiz':-.5,'neck-scale-depth':-.3,'*-hand-fingers-length-incr':1.0,'*-hand-fingers-diameter-decr':1.0,'*-hand-scale-incr':.35,'*-hand-fingers-distance-decr':1.0,'measure-shoulder-dist-incr':.4,'measure-waist-circ-decr':1.0,'hip-scale-horiz-decr':.5}
def face_patch(seed,**m):   # a real face (eyes shut, mouth open in a scream) cut from another person
    r=np.random.default_rng(seed); h=Human(dict(dict(gender=1,age=.6,muscle=.5,weight=.4,height=.5,proportions=.5),**m),{'head-oval':.4,'*-cheek-inner-decr':.7,'*-cheek-volume-decr':.6,'eye-*-closure':1.0,'mouth-open':r.uniform(.55,1.0),'mouth-retraction':.3,'eyebrows-*-inner-up':.8,'*-cheek-bones-incr':.6,'nose-scale-horiz':-.1,'mouth-scale-horiz':r.uniform(0,.5)})
    v=conv(h.v); e=conv(joint(h.v,RIG['eye.L']['head'])[None])[0]; c=np.array([0,e[1]-.005,e[2]-.035]); b=base(); W=weights(len(v)); hd=W['head']+W['jaw']+W['eye.L']+W['eye.R']
    f=[b.f[k] for k in BODY]; f=[q for q in f if all(hd[i]>.5 for i in q) and np.mean(v[q][:,1])<e[1]+.045]; used,f2=compact(len(v),f); return v[used]-c,f2
def heightfield(vf,ff,n=96,R=.105):  # face as a relief map looking along +Y: h(x,z)
    bvh=BVHTree.FromPolygons([Vector(p) for p in vf],[tuple(f) for f in ff]); H=np.full((n,n),np.nan)
    for a,z in enumerate(np.linspace(-R*1.25,R*1.25,n)):
        for b,x in enumerate(np.linspace(-R,R,n)):
            r=bvh.ray_cast(Vector((x,-.4,z)),Vector((0,1,0)),1)
            if r[0] is not None: H[a,b]=-r[0][1]
    return np.where(np.isnan(H),np.nanmin(H)-.01,H),R
def sample_h(H,R,x,z):
    n=H.shape[0]; fx=(x/R*.5+.5)*(n-1); fz=(z/(R*1.25)*.5+.5)*(n-1); ok=(fx>=0)&(fx<n-1)&(fz>=0)&(fz<n-1); i=np.clip(fx.astype(int),0,n-2); j=np.clip(fz.astype(int),0,n-2); u=fx-i; w=fz-j
    return H[j,i]*(1-u)*(1-w)+H[j,i+1]*u*(1-w)+H[j+1,i]*(1-u)*w+H[j+1,i+1]*u*w,ok
def press(v,H,R,c,F,U,scale,sink,only=None):  # push the skin over a face lying under it
    F=F/np.linalg.norm(F); U=U-F*(U@F); U/=np.linalg.norm(U); S=np.cross(U,F)*-1 if False else np.cross(F,U); d=v-c; x=(d@S)/scale; z=(d@U)/scale; y=d@F; g,ok=sample_h(H,R,x,z); g=g*scale-sink
    e=np.hypot(x/(R*.90),z/(R*1.24)); m=(1-smooth(e,.70,1.0))*ok*(1-smooth(np.abs(y),.10,.14)); core=1-smooth(e,.42,.74)
    if only is not None: m=m*only
    k=.012; over=(y+g+np.sqrt((y-g)**2+k*k))/2-k*.25          # skin stretched over the relief: only ever pushed outwards ...
    inn=np.maximum(g,y-.007); t=over*(1-core)+np.maximum(inn,over-.016)*core      # ... and sucked slightly into the eyes and the mouth
    return v+F*((t-y)*m)[:,None],m
def ripple(p,srcs,ph):  # two sound sources: the mouth and the chest; the waves interfere
    o=np.zeros(len(p))
    for c,amp,l0,l1,L in srcs: r=np.linalg.norm(p-c,axis=1); lam=l0+(l1-l0)*smooth(r,.02,.6); o+=amp*np.exp(-r/L)*smooth(r,.012,.05)*np.sin(2*np.pi*r/lam-ph)
    return o
def build():
    h=Human(MACRO,dict(FACE,**{'eye-*-closure':1.0})); stretch(h,{'upperarm01':1.22,'lowerarm01':1.50,'neck01':1.3,'neck03':1.1,'lowerleg01':1.12,'upperleg01':1.06,'spine03':1.06})
    h0=h.v.copy(); h.v=h.v+h.delta({'mouth-open':1.25,'mouth-retraction':.10,'neck-platysma':.8,'eyebrows-*-inner-up':.6}); c=Char('echo2',h)
    tr=clo(os.path.join(SYS,'clothes/male_casualsuit05')); fp=isl(tr,(2564,)); t0=recolor(tr.tex(),'echo2_rag0.png',(.075,.078,.072),.9,size=2048,seed=5,gamma=1.2); c.add_clo('rags',tr,None,fp); rg=c.parts['rags']; rg.data.materials.clear(); rv=get_co(rg)
    rg.data.materials.append(material('echo2_rags',color=ragged(t0,'echo2_rags.png',c,'rags',rv),normal=tr.tex('normalmapTexture'),rough=.85,double=True,alpha=True,spec=.25))
    W=weights(len(c.v)); b=base(); H_=lambda n:conv(joint(h.v,RIG[n]['head'])[None])[0]
    kn=H_('lowerleg01.L')[2]; hipz=H_('upperleg01.L')[2]; hide=[k for k in BODY if np.mean(c.v[b.f[k]][:,2])<hipz-.02 and np.mean(c.v[b.f[k]][:,2])>kn+.10 and abs(np.mean(c.v[b.f[k]][:,0]))<.3 and max(sum(W[q][i] for q in W if q.startswith(('upperarm','lowerarm','wrist','finger'))) for i in b.f[k])<.2]; hide=set(hide)
    fk=[k for k in BODY if k not in hide]; used,f=compact(len(c.v),[b.f[k] for k in fk]); ob=mesh('echo2_body',c.v[used],f,b.vt,[b.ft[k] for k in fk],None)
    for q,a in W.items():
        a=a[used]; nz=np.nonzero(a>1e-3)[0]
        if len(nz): g=ob.vertex_groups.new(name=q); [g.add([int(i)],float(a[i]),'REPLACE') for i in nz]
    m=ob.modifiers.new('s','SUBSURF'); m.levels=2; m.render_levels=2; m.boundary_smooth='PRESERVE_CORNERS'; bpy.context.view_layer.objects.active=ob; ob.select_set(True); bpy.ops.object.modifier_apply(modifier='s'); v=get_co(ob); print('hi',len(v))
    # ---- faces under the skin ----
    bvh=BVHTree.FromPolygons([Vector(p) for p in v],[tuple(p.vertices) for p in ob.data.polygons]); nk=H_('neck01'); sp=H_('spine03'); U=np.array([0,0,1.])
    faces=[face_patch(1,gender=0,age=.55),face_patch(2,age=.85,weight=.5),face_patch(3,age=.35),face_patch(4,gender=.1,age=.8,weight=.3),face_patch(5,age=.6,weight=.7)]; HF=[heightfield(*q) for q in faces]; M=np.zeros(len(v)); N0=vnormals(v,ob)
    # x, z below neck, side(+1 front/-1 back), face, scale, roll, sink
    for x,dz,sd,fi,sc_,roll,sink in [(-.072,-.155,1,0,.86,12,-.004),(.080,-.265,1,1,.88,-18,-.003),(-.045,-.410,1,2,.80,-10,-.004),(.075,-.17,-1,3,.94,-10,-.003),(-.07,-.33,-1,4,.94,14,-.002),(.055,-.47,-1,0,.78,-8,-.003)]:
        q=bvh.ray_cast(Vector((x,-1.0*sd,nk[2]+dz)),Vector((0,1.0*sd,0)),2)
        if q[0] is None: print('miss',x,dz); continue
        F=np.array([0,-1.0*sd,0])*.72+np.array(q[1])*(.28 if np.array(q[1])@np.array([0,-sd,0])>0 else -.28); F/=np.linalg.norm(F); Hf,R=HF[fi]; up=np.array(Matrix.Rotation(math.radians(roll),3,Vector(F))@Vector(U)); v,mm=press(v,Hf,R,np.array(q[0]),F,up,sc_,sink,only=smooth(N0@F,-.05,.3)); M=np.maximum(M,mm)
    set_co(ob,v); n,e=adjacency(ob); v=v*.0+lap(v,n,e,2,.35); set_co(ob,v)
    at=ob.data.attributes.new('face','FLOAT','POINT'); at.data.foreach_set('value',M.astype(np.float32))
    d=ob.modifiers.new('d','DECIMATE'); d.ratio=.16; d.use_collapse_triangulate=True; bpy.ops.object.modifier_apply(modifier='d'); v=get_co(ob); print('low',len(v),'tris',len(ob.data.polygons))
    M=np.empty(len(v),np.float32); ob.data.attributes['face'].data.foreach_get('value',M)
    gw={g.index:g.name for g in ob.vertex_groups}; pw={k:np.zeros(len(v)) for k in gw.values()}
    for i,vt in enumerate(ob.data.vertices):
        for g in vt.groups: pw[gw[g.group]][i]=g.weight
    t=sum(pw.values()); t[t==0]=1; pw={k:a/t for k,a in pw.items()}; ob.vertex_groups.clear()
    # ---- sound standing in the flesh ----
    mo=H_('oris05')*.5+H_('oris01')*.5; mo[2]-=.012; ch_=np.array(bvh.ray_cast(Vector((0,-1,nk[2]-.20)),Vector((0,1,0)),2)[0]); srcs=[(mo,.0036,.026,.05,.26),(ch_,.0066,.036,.055,.36)]
    nn=vnormals(v,ob); hand=sum(a for k,a in pw.items() if k.startswith(('wrist','finger','foot','toe'))); lim=1-hand; hd=pw['head']+pw['jaw']+pw.get('eye.L',0)+pw.get('eye.R',0); damp=(1-.95*smooth(M,.15,.8))*lim*(1-.93*smooth(hd,.15,.75))
    r0,r1=ripple(v,srcs,0),ripple(v,srcs,-np.pi/2); c.rip=(nn*(r0*damp)[:,None],nn*(r1*damp)[:,None]); c.flesh=v.copy(); v=v+c.rip[0]*.8; set_co(ob,v); c.parts['body']=ob; c.keys.pop('body',None); c.pw={'body':pw}
    return c,h0,M,srcs,HF
@cached
def _rag(src,out,seed): return src
def ragged(src,out,ch,part,v):
    a=load(src); n=a.shape[0]; ob=ch.parts[part]; me=ob.data; me.calc_loop_triangles(); uv=np.empty(len(me.loops)*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); lt=np.array([t.loops for t in me.loop_triangles]); vt=np.array([t.vertices for t in me.loop_triangles]); lo,hi=v[:,2].min(),v[:,2].max(); k=(v[:,2]-lo)/(hi-lo)
    m,_=raster(uv,lt,k[vt][...,None],1024); m=resize(m,n)[...,0]; ns=.65*noise(n,14,3,6)+.35*noise(n,5,9,4); fib=noise(n,190,4,2); cut=.17+.42*(ns-.32)*1.35+.05*fib; al=smooth(m,cut,cut+.012); hole=smooth(ns+.05*fib,.36,.375); al*=np.where(m<.62,np.maximum(hole,.0),1); a[...,:3]*=(.55+.6*noise(n,6,8,5))[...,None]; a[...,3]=al; return save(a,out)
def skin_tex(c,M,srcs):
    a=resize(load(os.path.join(SYS,'skins/old_caucasian_male/old_lightskinned_male_diffuse.png')),2048); l=lum(a)[...,None]; sk=a.copy(); sk[...,:3]=(l*.9+a[...,:3]*.10)*np.array([.60,.60,.575]); P,ok=body_map(c.v,1024); P=resize(P,2048)
    n1=noise(2048,8,13,6)[...,None]; sk[...,:3]*=.62+.62*n1; vn=np.maximum(veins(2048,12,7,.026),veins(2048,19,12,.022))[...,None]; sk[...,:3]*=1-vn*.42*np.array([1,.9,.82])
    # Chladni figure: the nodal lines of a vibrating plate, left in the skin like old scars
    X=P[...,0]/.21; Z=(P[...,2]-srcs[1][0][2])/.21; f=np.cos(3*np.pi*X)*np.cos(5*np.pi*Z)-np.cos(5*np.pi*X)*np.cos(3*np.pi*Z)+.5*(np.cos(2*np.pi*X)*np.cos(7*np.pi*Z)-np.cos(7*np.pi*X)*np.cos(2*np.pi*Z)); g=np.gradient(f); gm=np.hypot(g[0],g[1])+1e-4; ln=np.clip(1-np.abs(f)/(gm*3.4),0,1); f_=np.exp(-((P-srcs[1][0])**2).sum(2)/.055)*(noise(2048,10,5,4)>.42); ln=blur((ln*f_)[...,None],1); sk[...,:3]*=1-ln*.50*np.array([1,.95,.9])
    V=c.v; L=[]; mo=srcs[0][0]; e=conv(joint(c.h.v,RIG['eye.L']['head'])[None])[0]; f=V[:,1]<e[1]+.05
    L.append((f*spot(V,mo,(.040,.07,.040)),(.30,.26,.27)))
    for s_ in(1,-1):
        L.append((f*spot(V,(e[0]*s_,e[1]-.01,e[2]),(.026,.05,.020)),(.22,.20,.21)))
        for k in range(1,6): tp=conv(joint(c.h.v,RIG[f'finger{k}-3.'+('L' if s_>0 else 'R')]['head'])[None])[0]; L.append((spot(V,tp,(.07,.07,.07)),(.42,.39,.40)))
    return paint(c,sk,L)
def paint_faces(ob,sk,M,c):  # shade the hollows of the pressed-out faces: concavity of the finished mesh, baked into the UVs
    v=get_co(ob); n,e=adjacency(ob); s=lap(v,n,e,10); nn=vnormals(v,ob); cv=((v-s)*nn).sum(1); s2=lap(v,n,e,40); cv2=((v-s2)*nn).sum(1); sh=np.clip(1+np.clip(cv,-.004,.0015)*110+np.clip(cv2,-.012,.004)*32,.22,1.18)
    me=ob.data; me.calc_loop_triangles(); uv=np.empty(len(me.loops)*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); lt=np.array([t.loops for t in me.loop_triangles]); vt=np.array([t.vertices for t in me.loop_triangles]); m,ok=raster(uv,lt,sh[vt][...,None],1024); m[~ok]=1; m=blur(resize(m,sk.shape[0]),2); sk[...,:3]*=m; return sk
def tth(c):
    ob=teeth(c); a=load(clo(os.path.join(SYS,'teeth/teeth_base')).tex()); l=lum(a)[...,None]; a[...,:3]=(l*.7+a[...,:3]*.3)*np.array([.52,.47,.38]); ob.data.materials.clear(); ob.data.materials.append(material('echo2_teeth',color=save(a,'echo2_teeth.png'),rough=.3)); v=get_co(ob); m=v.mean(0); set_co(ob,(v-m)*np.array([.84,.88,.93])+m+np.array([0,.006,.002]))
def posture(c): return relaxed(c,arm=42,elbow=14,curl=(16,24,20),twist=50,legs=4,extra={'spine05':[((1,0,0),6)],'spine03':[((1,0,0),10)],'spine02':[((1,0,0),8),((0,1,0),4)],'spine01':[((1,0,0),12),((0,1,0),-7)],'neck01':[((1,0,0),10)],'neck03':[((1,0,0),2)],'head':[((1,0,0),-30),((0,1,0),6)],'clavicle.L':[((0,1,0),-5)],'clavicle.R':[((0,1,0),3)],'upperleg01.L':[((1,0,0),-9)],'upperleg01.R':[((1,0,0),-5)],'lowerleg01.L':[((1,0,0),17)],'lowerleg01.R':[((1,0,0),11)],'foot.L':[((1,0,0),-14)],'foot.R':[((1,0,0),-12)]})
if __name__=='__main__':
    s=reset(); t0=time.time(); c,h0,M,srcs,HF=build(); print('mesh',round(time.time()-t0,1)); sk=skin_tex(c,M,srcs); sk=paint_faces(c.parts['body'],sk,M,c)
    sc=Scalp(c); S=[]; rr=np.random.default_rng(6); R=[p for p in sc.sample(170,rr,front=8) if not(abs(p[0])<.030 and p[1]<sc.cy-.02)]
    def flow(p,n): d=p-sc.c; g=np.array([d[0]*8+.1,(-.2 if p[1]<sc.cy else .8),-1.0]); g=g-n*(g@n); return g/max(np.linalg.norm(g),1e-6)
    for p in R:
        P_,O=grow(sc,p,flow,rr.uniform(.16,.42),18,.08,.004,grav=1.0,inertia=.6,wave=(.004,.11,rr.uniform(0,6.28)),ramp=.01,clear=.003)
        if (np.diff(P_[:,2])>.002).any() or np.abs(np.diff(P_[:,0])).max()>.016: continue
        S.append((P_,O,rr.uniform(.005,.014),int(rr.choice([4,5,6,7])),rr.uniform(-.2,.2)))
    paths=atlas('echo2',(.03,.028,.026),(.05,.046,.042),(.07,.062,.055),seed=18); hob=cards(S,'echo2_hair',hair_material('echo2',paths,.3,.5),sc,rings=13,it=1); c.parts['hair']=hob; c.pw['hair']={'head':np.ones(len(hob.data.vertices))}
    sn=skin_normal('echo2',os.path.join(SYS,'skins/old_caucasian_male/old_lightskinned_male_diffuse.png'),1.0,.08); c.parts['body'].data.materials.append(material('echo2_skin',color=save(sk,'echo2_skin.png'),normal=sn,nstr=.42,rough=.42,sss=.05,spec=.55)); tth(c)
    finalize(c,posture(c),{},mush={'body':0,'rags':6}); 
    # travelling-wave keys: basis has no motion, waveA/waveB are a quarter period apart
    ob=c.parts['body']; base_=get_co(ob); wv=[lbs(c.flesh+k,c.pw['body'],c.M)-lbs(c.flesh,c.pw['body'],c.M) for k in c.rip]; flat=base_-wv[0]*.8; set_co(ob,flat); ob.shape_key_add(name='Basis')
    for nme,w_ in zip(('waveA','waveB'),wv): k=ob.shape_key_add(name=nme); k.data.foreach_set('co',(flat+w_).astype(np.float32).ravel()); k.value=0
    rescale(c,1.08); print({k:len(o.data.polygons) for k,o in c.parts.items()}); savechar(c,'echo2'); print('t',round(time.time()-t0,1),'top',c.rig['top'])
