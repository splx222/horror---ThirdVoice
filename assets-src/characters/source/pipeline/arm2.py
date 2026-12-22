# raw arm -> packed textures (islands cut out at their own scale, not rotated: the normal map stays valid), cuff pulled back, scaled -> gx/arm -> game/arm.glb
import os,json,sys; import numpy as np; from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); d=os.path.join(HERE,'gx','arm'); src=os.path.join(HERE,'gx','daniel'); Image.MAX_IMAGE_PIXELS=None
A=dict(np.load(os.path.join(d,'raw.npz'))); meta=json.load(open(os.path.join(d,'raw.json'))); K=.93; X=meta['extras']; fd=np.array(X['fd'])
sm=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1))
def pack(pid,mat,drop,size,out):
    T=A[pid+'_t']; UV=A[pid+'_uv'].copy(); N=A[pid+'_n']; I=A[pid+'_i']; keep=~np.isin(I,drop); T,UV,N,I=T[keep],UV[keep],N[keep],I[keep]
    m=meta['mats'][mat]; im={q:Image.open(os.path.join(src,m[q])).convert('RGB') for q in('map','nmap')}; w0=im['map'].width; pad=5; x=pad; hmax=0; new=UV.copy(); boxes=[]
    for i in sorted(np.unique(I),key=lambda i:-(I==i).sum()):
        q=UV[I==i].reshape(-1,2)*w0; q[:,1]=w0-q[:,1]; a=np.floor(q.min(0))-pad; b=np.ceil(q.max(0))+pad; boxes.append((i,a,b,x)); x+=int(b[0]-a[0]); hmax=max(hmax,int(b[1]-a[1]))
    S=max(x+pad,hmax); sheets={q:Image.new('RGB',(S,S),(128,128,255) if q=='nmap' else (120,90,70)) for q in im}
    for i,a,b,x0 in boxes:
        s=I==i; q=UV[s]*w0; q[...,1]=w0-q[...,1]; q[...,0]+=x0-a[0]; q[...,1]+=-a[1]; new[s]=np.stack([q[...,0]/S,1-q[...,1]/S],-1)
        for k,g in im.items(): f=g.width/w0; c=g.crop([int(round(v*f)) for v in(a[0],a[1],b[0],b[1])]).resize((int(b[0]-a[0]),int(b[1]-a[1])),Image.LANCZOS); sheets[k].paste(c,(x0,0))
    for k,g in sheets.items(): g=g.resize((size,size),Image.LANCZOS) if S>size else g; g.save(os.path.join(d,out[k])); m[k]=out[k]
    print(pid,'atlas',S,'->',min(S,size),'tris',len(T)); A[pid+'_t'],A[pid+'_uv'],A[pid+'_n']=T,new,N
pack('hand0','arm_skin',[],512,dict(map='arm_skin.png',nmap='arm_skin_n.png')); pack('sleeve0','arm_jacket',[0,2],512,dict(map='arm_jacket.png',nmap='arm_jacket_n.png'))
# the cuff ends just before the wrist bends: the last part of the sleeve is drawn back along the forearm
v=A['sleeve0_v']; u=v@fd; v=v-np.outer(sm(-.13,-.01,u)*.036,fd)
u=v@fd; ax=np.outer(u,fd); cen=v-ax; w=sm(-.16,-.05,u)[:,None]; v=ax+cen*(1-.17*w)   # a narrower cuff
A['sleeve0_v']=v*K; A['hand0_v']=A['hand0_v']*K
for b,M in X['frames'].items(): M[12]*=K; M[13]*=K; M[14]*=K
X['fore']*=K; X['upper']*=K
# drop unused vertices
for p in('hand0','sleeve0'):
    t=A[p+'_t']; us,inv=np.unique(t,return_inverse=True); A[p+'_t']=inv.reshape(-1,3); A[p+'_v']=A[p+'_v'][us]; A[p+'_w']=A[p+'_w'][us]
for q in('hand0_i','sleeve0_i','sleeve0_u'): A.pop(q,None)
np.savez_compressed(os.path.join(d,'data.npz'),**A); json.dump(meta,open(os.path.join(d,'meta.json'),'w'))
import packglb; packglb.build('arm')
