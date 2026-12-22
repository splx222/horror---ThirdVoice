import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from char import *; from wear import *; import eliz_face as E, eliz_hair, glob, time
def build(res=2048,hair=True):
    h=Human(E.MACRO,E.FACE); c=Char('eliz',h); C5=os.path.join(SYS,'clothes/male_casualsuit05')
    j=clo(C5); jt=recolor(j.tex(),'eliz_jacket.png',(.255,.225,.145),1.05,size=2048,seed=3); jn=j.tex('normalmapTexture'); fj=isl(j,(917,1350)); fp=isl(j,(2564,))
    dele=set(j.dele); sh=clo(os.path.join(SYS,'clothes/shoes03')); dele|=set(sh.dele)
    # keep the neck and the chest under the open collar
    vb=c.v; nk=conv(joint(h.v,RIG['neck01']['head'])[None])[0]; dele={i for i in dele if vb[i,2]<nk[2]+.0}
    c.add_clo('jacket',j,material('eliz_jacket',color=jt,normal=jn,rough=.85,double=True,spec=.25),fj); c.add_clo('trousers',j,material('eliz_trousers',color=recolor(j.tex(),'eliz_trousers.png',(.095,.092,.095),.55,size=2048,seed=5),normal=jn,rough=.9,spec=.2),fp)
    c.add_clo('shoes',sh,material('eliz_shoes',color=recolor(sh.tex(),'eliz_shoes.png',(.055,.048,.045),1,size=1024),rough=.45))
    rt=rib_tex('eliz',(.155,.155,.165)); turtleneck(c,low=-.50,mat=material('eliz_knit',color=rt[0],normal=rt[1],rough=.95,spec=.15,double=True))
    sk=resize(load(glob.glob(pack('skins01','skins/salty*/*.png'))[0]),2048)*.18+resize(load(os.path.join(SYS,'skins/middleage_caucasian_female/middleage_lightskinned_female_diffuse.png')),2048)*.82
    if hair: ob,sc=eliz_hair.make(c,[c.parts['jacket'],c.parts['knit']]); c.pw['hair']={'head':np.ones(len(ob.data.vertices))}; m=cap_mask(c,sc,.07,front=-11); sk[...,:3]=sk[...,:3]*(1-m*.9)+np.array([.16,.10,.065])*m*.9
    V=c.v; e=conv(joint(h.v,RIG['eye.L']['head'])[None])[0]; L=[]
    for s_ in(1,-1):
        x=e[0]*s_; f=V[:,1]<e[1]+.03
        L+=[(f*spot(V,(x,e[1]-.01,e[2]+.004),(.017,.04,.0095)),(.68,.58,.53)),(f*spot(V,(x-.004*s_,e[1]-.01,e[2]-.017),(.017,.04,.008)),(.80,.72,.71)),(f*spot(V,(x-.017*s_,e[1]-.01,e[2]+.0),(.007,.04,.012)),(.86,.77,.73)),(f*spot(V,(x+.012*s_,e[1]+.0,e[2]-.04),(.02,.04,.018)),(.98,.86,.83))]
    sk=calm_red(c,paint(c,sk,L),.44); lm=lip_mask(sk)[...,None]; sk[...,:3]*=1-lm*.5+lm*.5*np.array([.86,.62,.62]); sk[...,:3]*=np.array([.95,.90,.855])
    sn=skin_normal('eliz',os.path.join(SYS,'skins/old_caucasian_female/old_lightskinned_female_diffuse.png'),.55)
    c.add_body(material('eliz_skin',color=save(sk,'eliz_skin.png'),normal=sn,nstr=.6,rough=.5,sss=.10),dele); eyes(c,'bluegreen_eye',(.42,.40,.36)); brows(c,'eyebrow010',(.23,.15,.095)); lashes(c,'eyelashes01'); teeth(c); tears(c)
    return c
if __name__=='__main__':
    s=reset(); t0=time.time(); c=build(); finalize(c,relaxed(c),EXPR,mush={'jacket':14,'trousers':6}); tuck(c,['knit','jacket']); print({k:len(o.data.polygons) for k,o in c.parts.items()}); savechar(c,'eliz'); print('t',round(time.time()-t0,1))
