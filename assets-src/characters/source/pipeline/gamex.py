# light game version of a character: gamex.py -- name  ->  gx/<name>/{data.npz,meta.json,*.png}
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from core import *
from char import parts_of,get_co
from mathutils.bvhtree import BVHTree
a=sys.argv[sys.argv.index('--')+1:]; name=a[0]; out=os.path.join(HERE,'gx',name); os.makedirs(out,exist_ok=True)
# drop: parts that are never seen; morphs: kept expressions; bake: expression built into the shape; tol: hair strand tolerance (m); body/cloth: share of triangles kept
C={'eliz':dict(morphs=['cry','smile','frozen','talk','blink','scream'],tol=.0016,body=.75,cloth=.75,teeth=.18),
 'echo1':dict(morphs=['talk','smile'],tol=.0020,body=.45,cloth=.4,teeth=.12),
 'echo2':dict(morphs=['waveA','waveB'],tol=.0014,body=.36,cloth=1,teeth=.2),
 'scientist':dict(drop=['teeth'],bake={'frozen':.75},morphs=[],tol=.0022,body=.5,cloth=.45),
 'guard':dict(drop=['teeth'],bake={'frozen':.75},morphs=[],tol=.0022,body=.5,cloth=.45),
 'director':dict(drop=['teeth'],bake={'frozen':.75},morphs=[],tol=.0022,body=.5,cloth=.45),
 'daniel':dict(morphs=['smile','frozen','blink','talk'],tol=.0020,body=.6,cloth=.55,teeth=.12),
 'boy_film':dict(morphs=['smile','talk','blink'],tol=.0014,body=.7,cloth=.8,teeth=.15),'director_film':dict(morphs=['talk','blink','frozen'],tol=.0016,body=.7,cloth=.7,teeth=.15),
 'boy':dict(drop=['teeth'],bake={'frozen':.6},morphs=[],tol=.0020,body=.5,cloth=.6)}[name]
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE,'blend',name.replace('_film','')+'.blend'))
for o in [o for o in bpy.data.objects if o.type=='MESH' and any(o.name.endswith('_'+d) for d in C.get('drop',[]))]: bpy.data.objects.remove(o)
obs=[o for o in bpy.data.objects if o.type=='MESH']; rig=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
kind=lambda o:o.name.split('_')[-1]
def deltas(o):
    ks=o.data.shape_keys
    if not ks: return {}
    n=len(o.data.vertices); g=lambda k:(lambda b:(k.data.foreach_get('co',b),b.reshape(-1,3).astype(float))[1])(np.empty(n*3,np.float32)); b=g(ks.key_blocks[0]); r={k.name:g(k)-b for k in ks.key_blocks[1:]}; return {k:v for k,v in r.items() if np.abs(v).max()>1e-5}
def weights_of(o):
    n=len(o.data.vertices); gn=[g.name for g in o.vertex_groups]; W=np.zeros((n,len(BN)),np.float32)
    for v in o.data.vertices:
        for g in v.groups:
            if gn[g.group] in BI: W[v.index,BI[gn[g.group]]]+=g.weight
    return W
bones=[b for b in rig.data.bones if not b.name.startswith('toe')]; BN=[b.name for b in bones]; BI={b:i for i,b in enumerate(BN)}
BI.update({b.name:BI[b.parent.name] for b in rig.data.bones if b.name.startswith('toe')}); par=[BI[b.parent.name] if b.parent else -1 for b in bones]; head=np.array([b.head_local[:] for b in bones]); tail=np.array([b.tail_local[:] for b in bones])
def geo(o):  # triangles with per-corner uv + normal, vertex arrays
    me=o.data; me.calc_loop_triangles(); nt=len(me.loop_triangles); T=np.empty(nt*3,np.int32); me.loop_triangles.foreach_get('vertices',T); Lp=np.empty(nt*3,np.int32); me.loop_triangles.foreach_get('loops',Lp); mi=np.empty(nt,np.int32); me.loop_triangles.foreach_get('material_index',mi)
    nl=len(me.loops); uv=np.zeros(nl*2,np.float32); 
    if me.uv_layers: me.uv_layers[0].data.foreach_get('uv',uv)
    nn=np.empty(nl*3,np.float32); me.corner_normals.foreach_get('vector',nn); return T.reshape(-1,3),uv.reshape(-1,2)[Lp].reshape(-1,3,2),nn.reshape(-1,3)[Lp].reshape(-1,3,3),mi
# clothes, for hiding skin that can never be seen
CL=[o for o in obs if kind(o) in('jacket','jeans','trousers','shirt','knit','shoes','coat','uniform','tshirt','cloth','rags')]
def hidden(o,rings=2):
    V=[];F=[];n0=0
    for c in CL: T=geo(c)[0]; v=get_co(c); V+=[tuple(x) for x in v]; F+=[tuple(int(i)+n0 for i in t) for t in T]; n0+=len(v)
    bv=BVHTree.FromPolygons(V,F); v=get_co(o); T,_,N,_=geo(o); vn=np.zeros_like(v); np.add.at(vn,T.ravel(),N.reshape(-1,3)); vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-9; cov=np.zeros(len(v),bool)
    for i,(p,n) in enumerate(zip(v,vn)):
        n=Vector(n); t=n.orthogonal().normalized(); b=n.cross(t); p=Vector(p); ok=True
        for d in (n,(n+t).normalized(),(n-t).normalized(),(n+b).normalized(),(n-b).normalized()):
            h=bv.ray_cast(p-n*.004,d,.11)
            if h[0] is None: ok=False; break
        cov[i]=ok
    for _ in range(rings): bad=~cov[T].all(1); cov[np.unique(T[bad])]=False
    return cov
def cut(o,cov):
    import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); fs=[f for f in bm.faces if all(cov[v.index] for v in f.verts)]; bmesh.ops.delete(bm,geom=fs,context='FACES'); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); bm.to_mesh(o.data); bm.free(); o.data.update()
def bary(v,V,T):  # nearest point on the original surface -> triangle + weights
    bv=BVHTree.FromPolygons([tuple(x) for x in V],[tuple(int(i) for i in t) for t in T]); q=[bv.find_nearest(tuple(p)) for p in v]; ti=np.array([x[2] for x in q]); p=np.array([x[0][:] for x in q]); A,B,Cc=V[T[ti,0]],V[T[ti,1]],V[T[ti,2]]; e0,e1,e2=B-A,Cc-A,p-A; d00=(e0*e0).sum(1);d01=(e0*e1).sum(1);d11=(e1*e1).sum(1);d20=(e2*e0).sum(1);d21=(e2*e1).sum(1); dn=d00*d11-d01*d01+1e-20; y=(d11*d20-d01*d21)/dn; z=(d00*d21-d01*d20)/dn; w=np.stack([1-y-z,y,z],1).clip(0,1); return ti,w/w.sum(1,keepdims=True)
def decimate(o,ratio,keep=None):  # returns arrays; expressions and normals are carried over from the full mesh
    D=deltas(o); V=get_co(o); T,UV,N,mi=geo(o); vn=np.zeros_like(V); np.add.at(vn,T.ravel(),N.reshape(-1,3)); vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-9
    if o.data.shape_keys: o.shape_key_clear()
    if ratio<.99:
        for m in list(o.modifiers): o.modifiers.remove(m)
        m=o.modifiers.new('d','DECIMATE'); m.ratio=ratio; m.use_collapse_triangulate=True
        if keep is not None: g=o.vertex_groups.new(name='_keep'); [g.add([int(i)],float(k),'REPLACE') for i,k in enumerate(keep) if k>0]; m.vertex_group='_keep'; m.invert_vertex_group=True; m.vertex_group_factor=1.0
        bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='d')
    v=get_co(o); t,uv,n,mi=geo(o)
    if ratio<.99: ti,w=bary(v,V,T); vn2=(vn[T[ti]]*w[:,:,None]).sum(1); vn2/=np.linalg.norm(vn2,axis=1,keepdims=True)+1e-9; D={k:(d[T[ti]]*w[:,:,None]).sum(1) for k,d in D.items()}; n=vn2[t]
    return v,t,uv,n,mi,D,weights_of(o)
def thin(o,tol):  # hair strands: drop rings that lie (within tol) on the line between their neighbours
    me=o.data; n=len(me.vertices); v=get_co(o); comp=parts_of(o,n); st=np.nonzero(np.r_[True,comp[1:]!=comp[:-1]])[0]; en=np.r_[st[1:],n]; T,UV,N,mi=geo(o); vu=np.zeros((n,2)); vu[T.ravel()]=UV.reshape(-1,2); vn=np.zeros((n,3)); vn[T.ravel()]=N.reshape(-1,3); W=weights_of(o); keep=np.zeros(n,bool); F=[]; bad=0
    for s,e in zip(st,en):
        c=2 if e-s>2 and abs(vu[s+2,0]-vu[s,0])<1e-4 else 3; r=(e-s)//c
        if (e-s)%c or r<2: bad+=1; keep[s:e]=True; F.append(('raw',s,e)); continue
        P=v[s:e].reshape(r,c,3)
        k={0,r-1}; stack=[(0,r-1)]
        while stack:
            i,j=stack.pop()
            if j-i<2: continue
            A,B=P[i],P[j]; u=np.linspace(0,1,j-i+1)[1:-1]
            # position along by arc length of the middle line
            mid=P[i:j+1].mean(1); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(mid,axis=0),axis=1))]; u=(L/L[-1])[1:-1]; q=A[None]+(B-A)[None]*u[:,None,None]; d=np.linalg.norm(P[i+1:j]-q,axis=2).max(1); m=int(d.argmax())
            if d[m]>tol: k.add(i+1+m); stack+=[(i,i+1+m),(i+1+m,j)]
        ks=sorted(k); [keep.__setitem__(slice(s+q*c,s+q*c+c),True) for q in ks]; F.append(('s',s,ks,c))
    m=-np.ones(n,int); m[keep]=np.arange(keep.sum()); t=[]
    raw=np.zeros(n,bool)
    for f in F:
        if f[0]=='raw': raw[f[1]:f[2]]=True
        else:
            s,ks,c=f[1:]
            for i in range(len(ks)-1):
                for j in range(c-1): a0,b0=m[s+ks[i]*c+j],m[s+ks[i+1]*c+j]; t+=[(a0,a0+1,b0+1),(a0,b0+1,b0)]
    if raw.any(): t+=[tuple(m[q]) for q in T[raw[T].all(1)]]
    t=np.array(t); 
    # same winding as the source
    f0=T[0]; print('   hair strands',len(st),'odd',bad,'verts',n,'->',keep.sum())
    return v[keep],t,vu[keep][t],vn[keep][t],np.zeros(len(t),int),{},W[keep]
meta=dict(name=name,bones=BN,parents=par,parts=[],mats={}); arr=dict(head=head,tail=tail)
for o in obs:
    k=kind(o); n0=len(geo(o)[0])
    if C.get('bake') and o.data.shape_keys:
        D=deltas(o); v=get_co(o); v0=v+sum(D[q]*w for q,w in C['bake'].items() if q in D); o.shape_key_clear(); o.data.vertices.foreach_set('co',v0.astype(np.float32).ravel()); o.data.update()
    if k in('hair','stache'): R=thin(o,C['tol'])
    else:
        keep=None
        if k=='body':
            if name!='echo2': hc=hidden(o); print('   hidden',int(hc.sum()),'of',len(hc)); cut(o,hc)
            v=get_co(o); wh=weights_of(o); f=wh[:,[BI[b] for b in('head','jaw') if b in BI]].sum(1); fr=np.clip((-(v[:,1])-(-(v[f>.5,1]).mean()))/.05,0,1); keep=(f*fr*.9) if (f>.5).any() else None
        r={'body':C['body'],'teeth':C.get('teeth',.15)}.get(k,C['cloth'] if k in('jacket','jeans','trousers','shirt','knit','shoes','coat','uniform','tshirt','cloth','rags','tie','pocket','frame') else (.35 if k=='eyes' else 1)); R=decimate(o,r,keep)
    v,t,uv,n,mi,D,W=R
    for i,m in enumerate(o.data.materials):
        s=mi==i
        if not s.any(): continue
        pid=f'{k}{i}'; meta['parts'].append(dict(id=pid,mat=m.name,kind=k,morphs=[q for q in C['morphs'] if q in D])); arr[pid+'_v']=v; arr[pid+'_t']=t[s]; arr[pid+'_uv']=uv[s]; arr[pid+'_n']=n[s]; arr[pid+'_w']=W
        for q in C['morphs']:
            if q in D: arr[pid+'_m_'+q]=D[q]
        if m.name not in meta['mats']:
            nt=m.node_tree.nodes; b=nt['Principled BSDF']; e=dict(color=list(b.inputs['Base Color'].default_value)[:3],double=not m.use_backface_culling,alpha=b.inputs['Alpha'].is_linked,opacity=b.inputs['Alpha'].default_value)
            if b.inputs['Base Color'].is_linked: im=b.inputs['Base Color'].links[0].from_node.image; e['map']=im.name
            if b.inputs['Normal'].is_linked:
                nm=b.inputs['Normal'].links[0].from_node
                if nm.type=='NORMAL_MAP' and nm.inputs['Color'].is_linked: e['nmap']=nm.inputs['Color'].links[0].from_node.image.name; e['nstr']=nm.inputs['Strength'].default_value
            meta['mats'][m.name]=e
    print('  ',o.name,n0,'->',len(t),'morphs',[q for q in C['morphs'] if q in D])
for e in meta['mats'].values():
    for q in('map','nmap'):
        if q in e:
            im=bpy.data.images[e[q]]; p=os.path.join(out,os.path.splitext(e[q])[0]+'.png')
            if not os.path.exists(p): 
                src=bpy.path.abspath(im.filepath) if im.filepath else ''
                if src and os.path.exists(src) and src.lower().endswith('.png'): import shutil; shutil.copyfile(src,p)
                else: im.file_format='PNG'; im.filepath_raw=p; im.save()
            e[q]=os.path.basename(p)
np.savez_compressed(os.path.join(out,'data.npz'),**arr); json.dump(meta,open(os.path.join(out,'meta.json'),'w')); print('GX',name,'tris',sum(len(arr[p['id']+'_t']) for p in meta['parts']))
