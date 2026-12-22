# review sheets: one per character, one line-up, one in the game's look
from PIL import Image,ImageDraw,ImageFont
import os
O='out/'; D='sheets/'; os.makedirs(D,exist_ok=True); BG=(58,62,65); F=lambda s,b=0:ImageFont.truetype('C:/Windows/Fonts/'+('seguisb.ttf' if b else 'segoeui.ttf'),s)
CROP={'echo1_fh_Ftilt':(.14,.20,.86,1),'echo2_fh_Freach':(.05,.12,.95,1),'eliz_top_F':(.10,.22,.90,1)}
def op(f):
    i=Image.open(O+f+'.png').convert('RGB'); c=CROP.get(f); return i.crop((round(c[0]*i.width),round(c[1]*i.height),round(c[2]*i.width),round(c[3]*i.height))) if c else i
def row(files,H):
    a=[op(f) for f in files]; return [i.resize((round(i.width*H/i.height),H),1) for i in a]
def sheet(out,title,sub,rows):
    R=[row(f,h) for f,h in rows]; W=max(sum(i.width for i in r) for r in R); top=118; H=top+sum(r[0].height for r in R); im=Image.new('RGB',(W,H),BG); d=ImageDraw.Draw(im); d.text((40,24),title,font=F(44,1),fill=(236,234,226)); d.text((42,78),sub,font=F(22),fill=(172,176,168)); y=top
    for r in R:
        x=(W-sum(i.width for i in r))//2
        for i in r: im.paste(i,(x,y)); x+=i.width
        y+=r[0].height
    im.save(D+out+'.jpg',quality=92); print(out,im.size)
f=lambda n,*v:[f'{n}_{x}' for x in v]
sheet('1-elizabeth','Elizabeth','Reconstruction chamber, Ending A, Ending C. Below: crying, frozen, smiling, the top of her head',[(f('eliz','fc_F','f2_F','b1_F','b2_F','b3_F'),1000),(f('eliz','fc_Fcry','fc_Ffrozen','fc_Fsmile','top_F'),1000)])
sheet('2-echo-first-form','The Echo, first form','Medical wing. 2.05 m tall. Below: head tilt under horror light, waving',[(f('echo1','fc_F','f2_F','b1_F','b2_F','b3_F'),1000),(f('echo1','fh_Ftilt','bw_Fwave'),1100)])
sheet('3-echo-final-form','The Echo, final form','The chase. Faces of the people it recorded press out of its skin',[(f('echo2','fc_F','b1_F','b2_F','b3_F'),1000),(f('echo2','fh_Freach','t1_F','t3_F'),900)])
for n,k,t,s in(('4-scientist','scientist','Scientist','Living room of the changed station, white coat'),('5-guard','guard','Security guard','Living room, blue-grey uniform'),('6-director','director','Station director','Kitchen, the man in brown by the sink'),('7-little-daniel','boy','Little Daniel, 8','Playroom'),('8-daniel','daniel','Daniel, 20','Extra: his reflection in Ending B')): sheet(n,t,s,[(f(k,'fc_F','f2_F','b1_F','b2_F','b3_F'),1000)])
# line-up, true relative heights
P=[('eliz',1.67),('echo1',2.05),('echo2',1.96),('scientist',1.79),('guard',1.92),('director',1.70),('boy',1.30),('daniel',1.79)]; L=['Elizabeth','The Echo, first form','The Echo, final form','Scientist','Security guard','Station director','Little Daniel, 8','Daniel, 20']; px=430; ims=[]
for n,h in P: i=Image.open(f'{O}{n}_b1_F.png').convert('RGB'); k=h/1.68; ims.append(i.resize((round(i.width*.0+px*k*560/1000*1.75),round(px*k*1.75)),1))
H=max(i.height for i in ims); cw=360; im=Image.new('RGB',(cw*8,H+70),BG); d=ImageDraw.Draw(im)
for j,i in enumerate(ims):
    m=(i.width-cw)//2; c=i.crop((m,0,m+cw,i.height)) if m>0 else i; im.paste(c,(j*cw+(cw-c.width)//2,H-i.height)); d.text((j*cw+cw/2,H+18),L[j],font=F(26),fill=(225,224,216),anchor='mt')
im.save(D+'0-lineup.jpg',quality=92); print('lineup',im.size)
S='../viewer/shots_/'; ids=['elizabeth','echo-first-form','echo-final-form','scientist','guard','director','little-daniel','daniel']; w,h=640,560; im=Image.new('RGB',(w*4,h*2+118),(16,18,18)); d=ImageDraw.Draw(im); d.text((40,24),'How they will look in the game',font=F(44,1),fill=(236,234,226)); d.text((42,78),"Test corridor in the viewer: the game's own pixel shader and a flashlight like the game's. The models are not in the game yet",font=F(22),fill=(172,176,168))
for i,n in enumerate(ids): a=Image.open(S+n+'-face1.png').convert('RGB').crop((320,160,960,720)); im.paste(a,((i%4)*w,118+(i//4)*h)); d.text(((i%4)*w+20,118+(i//4)*h+h-40),L[i],font=F(24),fill=(235,233,225))
im.save(D+'9-in-the-game.jpg',quality=93); print('game',im.size)
