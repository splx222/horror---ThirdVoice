# render standard review views from a saved character: views.py -- name view[,view..] [samples] [expr=val,..]
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from core import *
a=sys.argv[sys.argv.index('--')+1:]; name=a[0]; vs=a[1].split(','); sm=int(a[2]) if len(a)>2 else 40; ex=dict((q.split('=')[0],float(q.split('=')[1])) for q in a[3].split(',')) if len(a)>3 and a[3] else {}; tag=a[4] if len(a)>4 else ''
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE,'blend',name+'.blend')); s=bpy.context.scene
p=bpy.context.preferences.addons['cycles'].preferences if 'cycles' in bpy.context.preferences.addons else (bpy.ops.preferences.addon_enable(module='cycles'),bpy.context.preferences.addons['cycles'].preferences)[1]
p.compute_device_type='OPTIX'; p.get_devices(); [setattr(d,'use',d.type!='CPU') for d in p.devices]; s.cycles.device='GPU'; s.cycles.samples=sm
if sm<30: s.cycles.samples=sm
r=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; e=r['eye']; ez=e[2]; H=r['top']; ex0,ey=0,e[1]
for o in bpy.data.objects:
    if o.type=='MESH' and o.data.shape_keys:
        for kb in o.data.shape_keys.key_blocks:
            if kb.name!='Basis': kb.value=ex.get(kb.name,0)
for o in bpy.data.objects:
    if o.name.endswith('_tears'): o.hide_render=ex.get('cry',0)<.05
k=H/1.68
import poses; poses.apply(r,a[5] if len(a)>5 else ''); bpy.context.view_layer.update()
if len(a)>5 and a[5]: hb=r.pose.bones['eye.L']; ez=hb.head[2]; ey=hb.head[1]; exx=(hb.head[0]+r.pose.bones['eye.R'].head[0])/2
else: exx=0; ey=0
for v in vs:
    out=f'{name}_{v}{tag}.png'
    if v[0]=='f':
        z=ez-.035*k; studio(z,'horror' if v=='fh' else 'soft',1.3); q={'f1':(-.12,-1.9),'f2':(1.35,-1.25),'f3':(-1.8,-.25),'f4':(1.0,1.6),'fh':(-.1,-1.85),'fc':(-.05,-1.1),'fs':(-1.35,-1.25),'ft':(-.1,-1.2)}[v]; shot(out,(q[0]*k+exx,q[1]*k+ey*.6,z),(exx,ey*.6 if v!='fc' else -.05+ey*.6,z),105,(700,800))
    elif v=='top': studio(ez+.1,'soft',1.4); shot(out,(exx-.1,-1.15,ez+.95),(exx,0,ez+.04),95,(700,800))
    elif v[0]=='t':
        cz=1.24*k; studio(cz+.1,'soft',1.7); q={'t1':(-.25,-2.6),'t2':(1.7,-2.0),'t3':(.5,2.6)}[v]; shot(out,(q[0]*k,q[1]*k,cz),(0,0,cz),100,(800,800))
    elif v=='bw': studio(1.6*k,'body',1.4); shot(out,(-.18*k,-5.2*k,1.1*k),(-.18*k,0,.90*k),92,(760,1000))
    elif v[0]=='b':
        studio(1.6*k,'body',1.4); q={'b1':(0,-5.2),'b2':(3.1,-4.1),'b3':(-1.5,4.9),'b4':(-5.2,0)}[v]; shot(out,(q[0]*k,q[1]*k,1.1*k),(0,0,.87*k),92,(560,1000))
    elif v[0]=='h':
        h=r['handL'] if v[1]!='r' else r['handR']; studio(h[2]+.1,'soft',1.2); q={'h1':(.5,-.9),'h2':(1.0,.1),'hr':(-.4,-.95),'hc':(.35,-1.2)}[v]; up=.16 if v=='hc' else 0; shot(out,(h[0]+q[0],h[1]+q[1],h[2]+.1+up),(h[0],h[1],h[2]-.01+up),75,(700,700))
