import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from char import *; from wear import *; from hair import *; import glob,time
MACRO=dict(gender=1,age=.50,muscle=.40,weight=.13,height=.50,proportions=.45)
FACE={'head-scale-vert':.45,'head-scale-horiz':-.45,'head-oval':.4,'forehead-scale-vert':.2,'forehead-temple-decr':.8,
 '*-cheek-volume-decr':1.0,'*-cheek-inner-decr':1.0,'*-cheek-bones-incr':.75,'*-eye-scale':.55,'*-eye-trans-out':.45,'*-eye-bag-incr':.7,'*-eye-bag-in':.5,'*-eye-eyefold-concave':.8,'eyebrows-trans-backward':-.2,
 'eye-*-opened-up':.22,'nose-scale-horiz':-.35,'nose-volume':-.4,'nose-width2':-.4,'nose-hump':.25,'nose-flaring-decr':.3,'mouth-scale-horiz':.75,'mouth-lowerlip-volume':-.7,'mouth-upperlip-volume':-.7,'mouth-lowerlip-height':-.5,'mouth-upperlip-height':-.4,'mouth-cupidsbow-decr':.6,'mouth-philtrum-volume-decr':.6,
 'chin-width':-.3,'chin-height':.35,'chin-bones-incr':.5,'neck-scale-vert':.8,'neck-scale-horiz':-.45,'neck-scale-depth':-.25,
 '*-hand-fingers-length-incr':1.0,'*-hand-fingers-diameter-decr':.8,'*-hand-fingers-distance-decr':.5,'measure-shoulder-dist-decr':1.0,'torso-scale-horiz-decr':.35}
def build():
    h=Human(MACRO,FACE); stretch(h,{'upperarm01':1.13,'neck01':1.12}); c=Char('echo1',h); C1=os.path.join(SYS,'clothes/male_casualsuit01'); j=clo(C1)
    # the clothes are cut for a normal body; then the forearms, hands and shins grow out of them
    jt=recolor(j.tex(),'echo1_cloth0.png',(.115,.125,.118),.95,size=2048,seed=11,gamma=1.15); c.add_clo('cloth',j,None)
    v0=c.v.copy(); stretch(h,{'lowerarm01':1.30,'wrist':1.0,'lowerleg01':1.12}); c.v=conv(h.v); lo=c.v[[i for k in BODY for i in base().f[k]]][:,2].min()
    ob=c.parts['cloth']; o=get_co(ob); ob.data.materials.clear(); f_=np.array([sum(1 for _ in ()) for _ in ()])
    cf=lambda v:smooth(np.abs(v[:,0]),.36,.52)*.9
    # shins grew downward: the trousers stay with the knees
    ob.data.materials.append(material('echo1_cloth',color=grime(jt,'echo1_cloth.png',c,'cloth',.85,(.035,.032,.024),o[:,2].min(),o[:,2].min()+.55,5,cf),normal=j.tex('normalmapTexture'),nstr=1.0,rough=.78,double=True,spec=.3)); c.remap={'cloth':{'wrist*':'lowerarm01','finger*':'lowerarm01','foot*':'lowerleg01','toe*':'lowerleg01'}}
    # skin: drained, cold, veined
    a=resize(load(os.path.join(SYS,'skins/old_caucasian_male/old_lightskinned_male_diffuse.png')),2048)*.5+resize(load(os.path.join(SYS,'skins/middleage_caucasian_male/middleage_lightskinned_male_diffuse.png')),2048)*.5
    l=lum(a)[...,None]; sk=a.copy(); sk[...,:3]=(l*.86+a[...,:3]*.14)*np.array([.70,.725,.69]); ns=noise(2048,9,3,6)[...,None]; sk[...,:3]*=.80+.36*ns; vn=np.maximum(veins(2048,2,7,.022),.8*veins(2048,9,11,.02))[...,None]; sk[...,:3]*=1-vn*.34*np.array([1,.86,.78])
    V=c.v; e=conv(joint(h.v,RIG['eye.L']['head'])[None])[0]; L=[]; f=V[:,1]<e[1]+.04
    for s_ in(1,-1):
        x=e[0]*s_; L+=[(f*spot(V,(x,e[1]-.01,e[2]),(.026,.05,.021)),(.30,.27,.29)),(f*spot(V,(x+.004*s_,e[1],e[2]-.05),(.017,.05,.030)),(.62,.60,.60))]
        for k in range(1,6):
            tp=conv(joint(h.v,RIG[f'finger{k}-3.'+('L' if s_>0 else 'R')]['tail'])[None])[0]; L.append((spot(V,tp,(.05,.05,.05)),(.40,.36,.37)))
        ft=conv(joint(h.v,RIG['toe1-1.'+('L' if s_>0 else 'R')]['head'])[None])[0]; L.append((spot(V,ft,(.09,.12,.06)),(.42,.38,.34)))
    mth=conv(joint(h.v,RIG['oris05']['head'])[None])[0]; L.append((f*spot(V,(0,mth[1],mth[2]),(.034,.05,.013)),(.62,.52,.56)))
    sk=paint(c,sk,L); sn=skin_normal('echo1',os.path.join(SYS,'skins/old_caucasian_male/old_lightskinned_male_diffuse.png'),1.0,.06)
    # thin wet hair plastered to the skull
    sc=Scalp(c); S=[]; rr=np.random.default_rng(3); R=sc.sample(400,rr,front=6)
    def flow(p,n): d=p-sc.c; g=np.array([d[0]*9+.12,(-.35 if p[1]<sc.cy+.03 else .8),-1.0]); g=g-n*(g@n); return g/max(np.linalg.norm(g),1e-6)
    for p in R:
        ln=rr.uniform(.05,.12); P,O=grow(sc,p,flow,ln,12,.05,.0025,grav=.7,inertia=.6,wave=(.0035,.07,rr.uniform(0,6.28)),ramp=.01,clear=.0022); S.append((P,O,rr.uniform(.0035,.009),int(rr.choice([3,4,5,5,6,7])),rr.uniform(-.15,.15)))
    paths=atlas('echo1',(.03,.028,.026),(.055,.05,.045),(.075,.068,.06),seed=8); hob=cards(S,'echo1_hair',hair_material('echo1',paths,.28,.5),sc,rings=13,it=1); c.parts['hair']=hob; c.pw={'hair':{'head':np.ones(len(hob.data.vertices))}}
    m,_=body_map((sc.mask(c.v,soft=.12,front=5))[:,None],1024); m=blur(resize(m,2048),4)*np.clip((noise(2048,40,4,4)[...,None]-.25)/.4,0,1); sk[...,:3]=sk[...,:3]*(1-m*.62)+np.array([.05,.045,.042])*m*.62
    slim(c,'cloth',1.16,('lowerarm01',)); c.add_body(material('echo1_skin',color=save(sk,'echo1_skin.png'),normal=sn,nstr=.5,rough=.47,sss=.06,spec=.5),uncover2(c,j.dele,.60,.78)); eyes(c,'ice_eye',(.60,.61,.60),(.58,.53,.50),.25); teeth(c)
    return c
def posture(c): return relaxed(c,arm=39,elbow=3,curl=(9,15,14),twist=58,legs=5,extra={'spine03':[((1,0,0),4)],'spine01':[((1,0,0),9),((0,1,0),-3)],'neck01':[((1,0,0),9)],'neck03':[((1,0,0),4)],'head':[((1,0,0),-14)],'clavicle.L':[((0,1,0),5)],'clavicle.R':[((0,1,0),5)]})
if __name__=='__main__':
    s=reset(); t0=time.time(); c=build(); finalize(c,posture(c),EXPR,mush={'cloth':8}); tuck(c,['cloth']); rescale(c,1.12); print({k:len(o.data.polygons) for k,o in c.parts.items()}); savechar(c,'echo1'); print('t',round(time.time()-t0,1),'top',c.rig['top'])
