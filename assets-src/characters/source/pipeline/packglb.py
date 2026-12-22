# npz -> small GLB for the game: quantised normals/uvs/weights, sparse expressions, WebP textures. packglb.py name [name..]
import sys,os,json,struct,io; import numpy as np; from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); Image.MAX_IMAGE_PIXELS=None
SZ={'eliz':dict(skin=1024,hair=512,jacket=1024,trousers=512,knit=512),'echo2':dict(skin=1024),'echo1':dict(skin=1024),'scientist':dict(skin=1024),'guard':dict(skin=1024,uniform=1024),'director':dict(skin=1024),'boy':dict(skin=1024,tshirt=1024),'daniel':dict(skin=1024,hair=512,jacket=1024),'arm':dict(hand=512,jacket=512)}
def tex(path,n,mode,q):
    im=Image.open(path)
    if mode=='rgb': im=im.convert('RGB')
    else:
        im=im.convert('RGBA'); a=np.asarray(im).astype(np.float32); al=a[...,3:]/255
        if mode=='hair' or mode=='cut':  # colour under transparent texels: spread the strand colour so no pale or dark fringe is filtered in
            m=(a[...,:3]*al).sum((0,1))/max(al.sum(),1); a[...,:3]=a[...,:3]*np.clip(al*3,0,1)+m*(1-np.clip(al*3,0,1)); im=Image.fromarray(a.clip(0,255).astype(np.uint8))
    s=n/max(im.size); 
    if s<1: im=im.resize((max(4,round(im.width*s)),max(4,round(im.height*s))),Image.LANCZOS)
    b=io.BytesIO(); im.save(b,'WEBP',quality=q,method=6,exact=True); return b.getvalue()
def build(name,src=None,dst=None):
    d=src or os.path.join(HERE,'gx',name); meta=json.load(open(os.path.join(d,'meta.json'))); A=np.load(os.path.join(d,'data.npz')); sz=SZ.get(name,{})
    J=dict(asset=dict(version='2.0',generator='third-voice'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],accessors=[],bufferViews=[],materials=[],textures=[],images=[],samplers=[dict(magFilter=9728,minFilter=9985,wrapS=10497,wrapT=10497)],skins=[],extensionsUsed=['KHR_mesh_quantization','EXT_texture_webp'],extensionsRequired=['KHR_mesh_quantization','EXT_texture_webp']); B=bytearray()
    def view(b,stride=None,target=None):
        while len(B)%4: B.append(0)
        v=dict(buffer=0,byteOffset=len(B),byteLength=len(b)); B.extend(b)
        if stride: v['byteStride']=stride
        if target: v['target']=target
        J['bufferViews'].append(v); return len(J['bufferViews'])-1
    CT={np.dtype('f4'):5126,np.dtype('u2'):5123,np.dtype('u4'):5125,np.dtype('u1'):5121,np.dtype('i1'):5120}
    def acc(a,ty,norm=False,mm=False,target=34962):
        a=np.ascontiguousarray(a); q=dict(componentType=CT[a.dtype],count=len(a),type=ty)
        if norm: q['normalized']=True
        if mm: q['min']=[float(x) for x in a.min(0)]; q['max']=[float(x) for x in a.max(0)]
        b=a; st=None
        if a.dtype.itemsize*(a.shape[1] if a.ndim>1 else 1)%4 and target==34962: pad=4//a.dtype.itemsize-a.shape[1]%(4//a.dtype.itemsize); b=np.concatenate([a,np.zeros((len(a),pad),a.dtype)],1); st=b.shape[1]*b.dtype.itemsize
        q['bufferView']=view(b.tobytes(),st,target); J['accessors'].append(q); return len(J['accessors'])-1
    yup=lambda v:np.stack([v[:,0],v[:,2],-v[:,1]],1)
    if meta.get('frame')=='three': yup=lambda v:v
    head=yup(A['head']); par=meta['parents']; nb=len(par)
    for i,b in enumerate(meta['bones']):
        p=par[i]; n=dict(name=b.replace('.','').replace('-','_'),translation=[round(float(x),6) for x in (head[i]-(head[p] if p>=0 else 0))])
        ch=[k for k in range(nb) if par[k]==i]
        if ch: n['children']=ch
        J['nodes'].append(n)
    ibm=np.tile(np.eye(4,dtype=np.float32),(nb,1,1)); ibm[:,3,:3]=-head   # column-major: translation in the last row of the flattened matrix
    J['skins'].append(dict(joints=list(range(nb)),skeleton=0,inverseBindMatrices=acc(ibm.reshape(nb,16),'MAT4',target=None)))
    J['scenes'][0]['nodes']+= [i for i in range(nb) if par[i]<0]
    mi={}; tc={}
    def texture(f,n,mode,q):
        k=(f,n,mode)
        if k not in tc: b=tex(os.path.join(d,f),n,mode,q); J['images'].append(dict(mimeType='image/webp',bufferView=view(b),name=os.path.splitext(f)[0])); J['textures'].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=len(J['images'])-1)))); tc[k]=len(J['textures'])-1; sizes[f]=len(b)
        return tc[k]
    sizes={}; tris=0; vs=0
    for p in meta['parts']:
        m=meta['mats'][p['mat']]; k=p['kind']
        if p['mat'] not in mi:
            base=sz.get(k if k!='body' else 'skin',512) if k in('body','hair','stache','coat','uniform','jacket','tshirt','cloth','rags','trousers','jeans','knit','hand','sleeve') else 256
            if k in('badge','name','patchL','patchR','idcard','pocket','brows','lashes'): base=128 if k!='brows' else 256
            g=dict(name=p['mat'],pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=1))
            if 'map' in m: g['pbrMetallicRoughness']['baseColorTexture']=dict(index=texture(m['map'],base,'hair' if k in('hair','stache') else 'cut' if m['alpha'] else 'rgb',90))
            else: g['pbrMetallicRoughness']['baseColorFactor']=[*m['color'],m.get('opacity',1)]
            if 'nmap' in m and k not in('hair','stache','shoes','lashes','tie','pocket'): g['normalTexture']=dict(index=texture(m['nmap'],512,'rgb',88),scale=m.get('nstr',1))
            if m['alpha'] or m.get('opacity',1)<1:
                bl=any(q in p['mat'] for q in('lens','tears')); g['alphaMode']='BLEND' if bl else 'MASK'
                if not bl: g['alphaCutoff']=.5 if 'eye' in p['mat'] else .36
            if m['double']: g['doubleSided']=True
            J['materials'].append(g); mi[p['mat']]=len(J['materials'])-1
        i=p['id']; V=A[i+'_v']; T=A[i+'_t']; UV=A[i+'_uv'].reshape(-1,2); N=A[i+'_n'].reshape(-1,3); W=A[i+'_w']; c=T.ravel(); N=N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
        key=np.concatenate([c[:,None].astype(np.int64),np.round(UV*8192).astype(np.int64),np.round(N*40).astype(np.int64)],1); _,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); src_=c[first]; uv=UV[first].astype(np.float32); n=yup(N[first]); w=W[src_].copy(); vs+=len(first); tris+=len(T)
        # vertex order by first use (cache friendly)
        o=np.argsort(first); r=np.empty_like(o); r[o]=np.arange(len(o)); src_=src_[o]; uv=uv[o]; n=n[o]; w=w[o]; idx=r[inv]
        top=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,top,1); ww[ww<.004]=0; s=ww.sum(1,keepdims=True); bad=s[:,0]<1e-6; ww[bad]=[1,0,0,0]; ww/=ww.sum(1,keepdims=True); wq=np.floor(ww*255+.5).astype(int); wq[:,0]+=255-wq.sum(1); top[wq==0]=0
        uv[:,1]=1-uv[:,1]; at=dict(POSITION=acc(yup(V)[src_].astype(np.float32),'VEC3',mm=True),NORMAL=acc(np.round(n*127).clip(-127,127).astype(np.int8),'VEC3',norm=True))
        if 'map' in m or 'nmap' in m: at['TEXCOORD_0']=acc(np.round(uv*65535).astype(np.uint16),'VEC2',norm=True) if uv.min()>=0 and uv.max()<=1 else acc(uv.astype(np.float32),'VEC2')
        at['JOINTS_0']=acc(top.astype(np.uint8),'VEC4'); at['WEIGHTS_0']=acc(wq.astype(np.uint8),'VEC4',norm=True)
        pr=dict(attributes=at,indices=acc(idx.astype(np.uint16 if len(src_)<65535 else np.uint32),'SCALAR',target=34963),material=mi[p['mat']]); names=[]
        for q in p['morphs']:
            D=yup(A[f'{i}_m_{q}'])[src_]; nz=np.nonzero(np.abs(D).max(1)>2e-5)[0]; names.append(q); t=dict(componentType=5126,count=len(src_),type='VEC3',min=[float(x) for x in np.minimum(D.min(0),0)],max=[float(x) for x in np.maximum(D.max(0),0)])
            if len(nz)<.7*len(src_): t['sparse']=dict(count=max(1,len(nz)),indices=dict(bufferView=view((nz if len(nz) else np.array([0])).astype(np.uint16).tobytes()),componentType=5123),values=dict(bufferView=view(D[nz if len(nz) else [0]].astype(np.float32).tobytes())))
            else: t['bufferView']=view(D.astype(np.float32).tobytes(),None,34962)
            J['accessors'].append(t); pr.setdefault('targets',[]).append(dict(POSITION=len(J['accessors'])-1))
        me=dict(name=i,primitives=[pr]); 
        if names: me['extras']=dict(targetNames=names); me['weights']=[0]*len(names)
        J['meshes'].append(me); J['nodes'].append(dict(name=k+('' if i.endswith('0') else i[-1]),mesh=len(J['meshes'])-1,skin=0)); J['scenes'][0]['nodes'].append(len(J['nodes'])-1)
    if meta.get('extras'): J['scenes'][0]['extras']=meta['extras']
    for k in('textures','images'):
        if not J[k]: del J[k]
    while len(B)%4: B.append(0)
    J['buffers']=[dict(byteLength=len(B))]; js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); out=dst or os.path.join(HERE,'game',name+'.glb'); os.makedirs(os.path.dirname(out),exist_ok=True)
    open(out,'wb').write(struct.pack('<III',0x46546C67,2,20+len(js)+8+len(B))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(B),0x004E4942)+bytes(B)); print(name,round(os.path.getsize(out)/1e6,2),'MB tris',tris,'verts',vs,'tex KB',sum(sizes.values())//1024,{k:v//1024 for k,v in sizes.items()})
if __name__=='__main__':
    for n in sys.argv[1:]: build(n)
