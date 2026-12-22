# Daniel's right arm for the first-person view: hand skin + jacket sleeve in the hand's own frame (fingers -z, back +y, thumb -x) -> gx/arm
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from core import *
from char import get_co
out=os.path.join(HERE,'gx','arm'); os.makedirs(out,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE,'blend','daniel.blend'))
ob=bpy.data.objects; rig=[o for o in ob if o.type=='ARMATURE'][0]; B={b.name:(np.array(b.head_local[:]),np.array(b.tail_local[:])) for b in rig.data.bones}
nz=lambda v:v/np.linalg.norm(v)
W=B['wrist.R'][0]; E=B['lowerarm01.R'][0]; S=B['upperarm01.R'][0]; k=lambda f,j:B[f'finger{f}-{j}.R']
z=-nz((k(3,1)[0]*.6+k(4,1)[0]*.4)-W); x=k(5,1)[0]-k(2,1)[0]; x=nz(x-z*x.dot(z)); y=np.cross(z,x); R=np.stack([x,y,z])   # rows: world -> hand
C=lambda p:(np.asarray(p)-W)@R.T
print('det',np.linalg.det(R)); 
for f in range(1,6): print('finger',f,[C(k(f,j)[0]).round(4).tolist() for j in(1,2,3)],'tip',C(k(f,3)[1]).round(4).tolist())
print('elbow',C(E).round(4),'shoulder',C(S).round(4),'fore',np.linalg.norm(E-W).round(4),'upper',np.linalg.norm(S-E).round(4))
def frame(o,mz,hx):  # origin, -z direction, hinge x
    zz=-nz(mz); xx=nz(hx-zz*np.dot(hx,zz)); return np.block([[np.stack([xx,np.cross(zz,xx),zz],1),np.asarray(o)[:,None]],[np.zeros((1,3)),np.ones((1,1))]])
def rot_between(a,b):
    v=np.cross(a,b); c=a.dot(b); K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
cw,ce,cs=np.zeros(3),C(E),C(S); fd=nz(cw-ce); Rf=rot_between(np.array([0,0,-1.]),fd)       # forearm: the hand's frame swung onto the forearm's direction
fr={'hand':np.eye(4)}; F=np.eye(4); F[:3,:3]=Rf; fr['fore']=F.copy(); fr['cuff']=F.copy(); fr['twist']=F.copy()
ud=nz(cs-ce); hinge=nz(np.cross(ud,fd)); zz=ud; xx=hinge; U=np.eye(4); U[:3,:3]=np.stack([xx,np.cross(zz,xx),zz],1); U[:3,3]=ce; fr['upper']=U
hf=Rf.T@hinge; print('hinge in fore frame',hf.round(3),'angle',np.degrees(np.arctan2(hf[1],hf[0])).round(1))
for f in range(1,6):
    p=[C(k(f,j)[0]) for j in(1,2,3)]+[C(k(f,3)[1])]; d=[nz(p[i+1]-p[i]) for i in range(3)]
    h=np.cross(d[0],d[2]) if f>1 else np.cross(d[1],d[2]); 
    if f==1: h=np.cross(d[0],d[2])
    h=nz(h); 
    # curling turns -z toward -y: rotation about +x by a negative angle, so hinge x = -(d0 x d2)
    h=-h
    for j in range(3): fr[f'f{f}{j+1}']=frame(p[j],d[j],h)
    print('f',f,'hinge',h.round(3),'curl deg',[round(float(np.degrees(np.arccos(np.clip(d[i].dot(d[i+1]),-1,1)))),1) for i in range(2)],'len',[round(float(np.linalg.norm(p[i+1]-p[i])),4) for i in range(3)])
BN=['upper','fore','cuff','twist','hand']+[f'f{f}{j}' for f in range(1,6) for j in(1,2,3)]; BI={b:i for i,b in enumerate(BN)}
def geo(o):
    me=o.data; me.calc_loop_triangles(); nt=len(me.loop_triangles); T=np.empty(nt*3,np.int32); me.loop_triangles.foreach_get('vertices',T); Lp=np.empty(nt*3,np.int32); me.loop_triangles.foreach_get('loops',Lp); nl=len(me.loops); uv=np.zeros(nl*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv)
    nn=np.empty(nl*3,np.float32); me.corner_normals.foreach_get('vector',nn); return T.reshape(-1,3),uv.reshape(-1,2)[Lp].reshape(-1,3,2),nn.reshape(-1,3)[Lp].reshape(-1,3,3)
def groups(o):
    gn=[g.name for g in o.vertex_groups]; D={}
    for v in o.data.vertices:
        for g in v.groups: D.setdefault(gn[g.group],np.zeros(len(o.data.vertices)))[v.index]=g.weight
    return D
sm=lambda e0,e1,t:(lambda q:q*q*(3-2*q))(np.clip((t-e0)/(e1-e0),0,1))
def islands(T,UV):  # triangles joined by shared uv corners
    key={}; par=list(range(len(T)))
    def fd_(i):
        while par[i]!=i: par[i]=par[par[i]]; i=par[i]
        return i
    for t in range(len(T)):
        for c in range(3):
            q=(int(T[t,c]),round(float(UV[t,c,0]),5),round(float(UV[t,c,1]),5)); 
            if q in key: par[fd_(t)]=fd_(key[q])
            else: key[q]=t
    r=np.array([fd_(i) for i in range(len(T))]); return np.unique(r,return_inverse=True)[1]
meta=dict(name='arm',frame='three',bones=BN,parents=[-1]*len(BN),parts=[],mats={}); arr=dict(head=np.zeros((len(BN),3)),tail=np.zeros((len(BN),3))); atlas={}
# ---- hand skin
o=ob['daniel_body']; o.shape_key_clear() if o.data.shape_keys else None; v=C(get_co(o)); T,UV,N=geo(o); N=N@R.T; g=groups(o); w=np.zeros((len(v),len(BN)))
for n,q in g.items():
    if not n.endswith('.R'): continue
    if n.startswith('finger'): w[:,BI['f'+n[6]+n[8]]]+=q
    elif n.startswith('wrist') or n.startswith('meta'): w[:,BI['hand']]+=q
    elif n.startswith('lowerarm'): w[:,BI['twist']]+=q
s=w.sum(1); u=v@fd; own=(s>.5)&(np.linalg.norm(v-ce*.0,axis=1)<.3); t=T[own[T].all(1)]; m=own[T].all(1); UV=UV[m]; N=N[m]; w/=np.maximum(s[:,None],1e-6)
# the skin of the wrist: turning (twist) and bending (hand) meet over a few centimetres
isl=islands(t,UV); print('hand tris',len(t),'islands',isl.max()+1)
def pack(name,src,UV,isl,width):
    from PIL import Image
    return
for i in range(isl.max()+1): q=UV[isl==i]; print('   island',i,int((isl==i).sum()),(q.reshape(-1,2).min(0)*2048).round(),(q.reshape(-1,2).max(0)*2048).round())
arr.update(hand0_v=v,hand0_t=t,hand0_uv=UV,hand0_n=N,hand0_w=w,hand0_i=isl); meta['parts'].append(dict(id='hand0',mat='arm_skin',kind='hand',morphs=[])); meta['mats']['arm_skin']=dict(color=[1,1,1],double=False,alpha=False,opacity=1,map='daniel_skin.png',nmap='daniel_skin_n.png',nstr=1)
# ---- sleeve
o=ob['daniel_jacket']; v=C(get_co(o)); T,UV,N=geo(o); N=N@R.T; g=groups(o); w=np.zeros((len(v),len(BN))); A=np.zeros(len(v)); L=np.zeros(len(v))
for n,q in g.items():
    if n.endswith('.R'):
        if n.startswith('upperarm'): A+=q
        elif n.startswith('lowerarm') or n.startswith('wrist') or n.startswith('finger'): L+=q
own=(A+L)>.45; m=own[T].all(1); t=T[m]; UV=UV[m]; N=N[m]; u=v@fd; print('sleeve tris',len(t),'u of the cuff',u[own].max().round(4)); c=sm(-.17,-.02,u); tot=np.maximum(A+L,1e-6)
w[:,BI['upper']]=A/tot; w[:,BI['fore']]=L/tot*(1-c); w[:,BI['cuff']]=L/tot*c
isl=islands(t,UV); print('sleeve islands',isl.max()+1)
for i in range(isl.max()+1): q=UV[isl==i]; print('   island',i,int((isl==i).sum()),(q.reshape(-1,2).min(0)*2048).round(),(q.reshape(-1,2).max(0)*2048).round())
e=u[own]; print('u hist',np.histogram(e,12)); rr=np.linalg.norm(v-np.outer(u,fd),axis=1); print('radius near the cuff',rr[own&(u>u[own].max()-.03)].min().round(4),rr[own&(u>u[own].max()-.03)].max().round(4))
arr.update(sleeve0_v=v,sleeve0_t=t,sleeve0_uv=UV,sleeve0_n=N,sleeve0_w=w,sleeve0_i=isl,sleeve0_u=u); meta['parts'].append(dict(id='sleeve0',mat='arm_jacket',kind='sleeve',morphs=[])); meta['mats']['arm_jacket']=dict(color=[1,1,1],double=True,alpha=False,opacity=1,map='daniel_jacket2.png',nmap='male_casualsuit05_normal.png',nstr=1)
meta['extras']=dict(frames={b:[round(float(q),6) for q in M.T.ravel()] for b,M in fr.items()},fore=float(np.linalg.norm(E-W)),upper=float(np.linalg.norm(S-E)),fd=fd.tolist())
np.savez_compressed(os.path.join(out,'raw.npz'),**arr); json.dump(meta,open(os.path.join(out,'raw.json'),'w'))
