from hair import *
def make(ch,extra=None,seed=5):
    sc=Scalp(ch,extra); part0=.017; FR=-11      # parting on her left; hairline lowered to natural thirds
    cy=sc.cy+.012; nz=np.random.default_rng(9).normal(size=64)
    def mk(shift,down=0):   # every layer parts at a slightly different, wandering line, so the layers cover each other's seam
        def flow(p,n):
            part=part0+shift+.004*np.interp(p[1]*260%63,np.arange(64),nz); crown=np.array([part*.6,cy,0])
            d=p-sc.c; side=1. if p[0]>part else -1.; bk=smooth(p[1]-cy,-.035,.03); fr=smooth(cy-p[1],.02,.085)
            side_f=np.array([side*(1-.55*smooth(p[1]-cy,-.07,.0)),.30-.18*fr*(down>0)+.12*fr+1.25*smooth(p[1]-cy,-.075,.0),-down*fr]); rad=p-crown; rad[2]=0; rad=rad/max(np.linalg.norm(rad),.012)
            f=side_f*(1-bk)+(rad*np.array([1,1,1])+np.array([0,.9*np.exp(-np.hypot(*(p-crown)[:2])/.05),0]))*bk; f=f+np.array([0,0,-1.1])*smooth(max(abs(d[0])/sc.halfw,(p[1]-sc.cy)/(sc.back-sc.cy)),.45,1.0)
            f=f-n*(f@n); return f/max(np.linalg.norm(f),1e-6)
        return flow
    S=[]
    def one(p,rr,flow,vol,L,w,cols,amp,lift,curl,ramp=.05,twist=.28,steps=18):
        phi,el=sc.ang(p); hi=smooth(p[2],sc.eye[2]+.01,sc.top-.01); ln=(L*(.62+.42*hi))*rr.uniform(.88,1.07)
        clump=np.floor(np.degrees(phi)/24)+np.floor(p[2]*40)*7; ph=(clump*2.399)%6.283+rr.uniform(-.35,.35); b_=smooth(p[1]-cy,-.085,-.01); near=np.exp(-abs(p[0]-part0)/.022)*hi*(1-b_); ramp=ramp*(1+1.3*b_*hi); lift=lift*(1-.7*b_*hi)
        P,O=grow(sc,p,flow,ln,steps,lift*(.35+.45*hi)+.12*lift*near,vol*rr.uniform(.85,1.15)*(.62+.38*hi)*(1-.35*np.exp(-abs(p[0]-part0)/.016)*b_*hi),grav=.55,inertia=.55,curl=curl*rr.uniform(.4,1.3),wave=(amp*1.45*rr.uniform(.6,1.25),rr.uniform(.085,.115),ph),rng=rr,flare=1.25,ramp=ramp*(1+.15*near))
        S.append((P,O,w*rr.uniform(.85,1.2),int(rr.choice(cols)),rr.uniform(-twist,twist)))
    def layer(n,vol,L,w,cols,amp,lift,curl,sd,shift,**k):
        rr=np.random.default_rng(sd); fl=mk(shift)
        for p in sc.sample(n,rr,front=FR): one(p,rr,fl,vol,L,w,cols,amp,lift,curl,**k)
    layer(140,.006,.215,.034,[0,1,2,3],.004,.3,.7,seed+1,.0)       # inner, dense: hides the scalp
    layer(170,.016,.250,.030,[0,1,2,3],.008,.7,.9,seed+2,-.012)    # body
    layer(150,.026,.262,.024,[0,1,4,5],.010,.9,1.0,seed+3,.014)    # top volume
    layer(55,.031,.246,.017,[4,5,6,7],.012,1.0,.8,seed+4,.004)     # wisps
    # hair swept across the parting from her left to her right, and the ridge just behind it: closes the seam
    rr=np.random.default_rng(seed+5); allp=sc.sample(900,rr,front=FR); d=abs(allp[:,0]-part0); top=allp[(d<.024)&(allp[:,1]<cy+.03)]
    for i,p in enumerate(top[:64]):
        over=mk(.030 if i%3 else -.030); one(p,rr,over,(.012,.020,.027)[i%3],.26,.030,[0,1,2,3],.007,.55,.9,ramp=.03,twist=.12)
    # front hairline: soft strands that fall over the corners of the forehead
    phi,el=sc.ang(allp); edge=(np.abs(phi)<1.25)&(el<sc.hairline(phi,front=FR)+.16); fr=allp[edge]; fl=mk(.0,.42)
    for i,p in enumerate(fr[:80]): one(p,rr,fl,(.006,.012,.018)[i%3],.235,.022,[1,2,4,5],.007,.28,.9,ramp=.05,twist=.2)
    # crown: hair combed straight back over the whorl
    cr=allp[(np.hypot(allp[:,0]-part0*.6,allp[:,1]-cy)<.045)]
    def back(p,n): f=np.array([(p[0]-part0*.6)*9,1.,0])+np.array([0,0,-1.2])*smooth((p[1]-sc.cy)/(sc.back-sc.cy),.45,1.0); f=f-n*(f@n); return f/max(np.linalg.norm(f),1e-6)
    for i,p in enumerate(cr[:46]):
        q,n_,_=sc.near(p+np.array([0,-.034,.0])); one(q+n_*.001,rr,back,(.009,.014,.019)[i%3],.28,.026,[0,1,2,3,4],.005,.16,.9,ramp=.06,twist=.10)
    # fine loose strands over everything: they break up the edges of the wider locks
    layer(230,.0275,.255,.0085,[4,5,5,6,7],.011,.8,.9,seed+7,.006,steps=16); layer(120,.021,.235,.0075,[5,6,7],.009,.7,.8,seed+8,-.02,steps=16)
    paths=atlas(ch.n,(.215,.137,.088),(.345,.222,.143),(.49,.345,.23),seed=3,grey=.02)
    ob=cards(S,ch.n+'_hair',hair_material(ch.n,paths),sc,rings=18,it=3); ch.parts['hair']=ob; print('hair cards',len(S),'tris',len(ob.data.polygons)*2); return ob,sc
