import math
from mathutils import Matrix,Vector
def turn(r,b,*rots):  # world-axis rotations about the bone head
    import bpy; pb=r.pose.bones[b]; bpy.context.view_layer.update(); m=pb.matrix.copy(); h=m.to_translation(); R=Matrix.Identity(4)
    for ax,dg in rots: R=Matrix.Rotation(math.radians(dg),4,Vector(ax))@R
    pb.matrix=Matrix.Translation(h)@R@Matrix.Translation(-h)@m; bpy.context.view_layer.update()
X,Y,Z=(1,0,0),(0,1,0),(0,0,1)
def tilt(r): turn(r,'neck03',(Y,7)); turn(r,'head',(Y,15),(X,-4))
def wave(r): tilt(r); turn(r,'clavicle.R',(Y,8)); turn(r,'upperarm01.R',(Y,40),(X,-16)); turn(r,'lowerarm01.R',(Y,112),(X,-10)); turn(r,'wrist.R',(Z,-55),(Y,-16))
def reach(r):
    turn(r,'spine02',(X,14)); turn(r,'neck01',(X,-6)); turn(r,'head',(X,-10),(Y,8))
    for s,k in(('.L',1),('.R',-1)): turn(r,'upperarm01'+s,(X,-52-6*k),(Z,-10*k)); turn(r,'lowerarm01'+s,(X,-26+8*k)); turn(r,'wrist'+s,(X,14))
def lean(r): turn(r,'spine03',(X,10)); turn(r,'spine01',(X,8)); turn(r,'neck03',(X,-6)); turn(r,'head',(X,-12),(Y,10))
def sink(r): turn(r,'neck01',(X,10)); turn(r,'head',(X,9)); 
def apply(r,n):
    if n: globals()[n](r)
