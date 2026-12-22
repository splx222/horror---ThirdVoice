(async()=>{ window.RUN4_DONE=false;
window.RUN4=(async()=>{
  const t0=performance.now(); BOT.say('scene9 start tasks');
  const openDoorAt=async(x,z,tag)=>{ const d=BOT.find(/^Открыть$/).filter(it=>{const p=G.act.anchorOf(it)(); return Math.abs(p.x-x)<1.2&&Math.abs(p.z-z)<1.2;})[0]; if(!d){ BOT.say('no door '+tag); return; } const n=BOT.nearPoint(G.act.anchorOf(d)()); if(n) BOT.tp(n.x,n.z,n.yaw); await BOT.sleep(250); BOT.say('open '+tag); d.onUse(d); await BOT.sleep(400); await BOT.until(()=>!G.actBusy,20,'act'); await BOT.sleep(700); };
  // the fuse: Ward A, the filing cabinet on the east wall (x -110.3, z -56.6)
  BOT.tp(-122,-60.7,Math.PI); await BOT.sleep(1500); await openDoorAt(-122,-59.4,'ward A'); BOT.tp(-122,-57.5,0); await BOT.sleep(1500);
  for (let k=0;k<4 && !BOT.find(/Взять: Предохранитель/).length;k++){ const ds=BOT.find(/Выдвинуть ящик/).filter(it=>{const p=G.act.anchorOf(it)(); return p.x<-110&&p.x>-112.5&&Math.abs(p.z+56.6)<0.8;}); if(!ds.length){ BOT.say('no WA drawers'); break; } const it=ds[k%ds.length]; const n=BOT.nearPoint(G.act.anchorOf(it)()); if(n) BOT.tp(n.x,n.z,n.yaw); await BOT.sleep(200); it.onUse(it); await BOT.sleep(400); await BOT.until(()=>!G.actBusy,20,'act'); }
  BOT.say('fuse take'); await BOT.use(/Взять: Предохранитель/); await BOT.examineDone(2);
  // distributor 1 (door on the corridor's north side at x -118)
  BOT.tp(-118,-39,Math.PI/2); await BOT.sleep(2500); await openDoorAt(-118,-37.6,'D1');
  await BOT.use(/Рубильник распределителя 1|Рубильник \(/); await BOT.until(()=>G.fired('d1'),20,'d1'); BOT.say('d1 done');
  BOT.tp(-118,-39.2,Math.PI/2); await BOT.sleep(6000); BOT.tp(-130,-39.2,Math.PI/2); await BOT.sleep(5000);
  // distributor 2 (x -142)
  BOT.tp(-140,-39.2,Math.PI/2); await BOT.sleep(3500); await openDoorAt(-142,-37.6,'D2');
  await BOT.use(/Рубильник распределителя 2/); await BOT.until(()=>G.fired('d2'),20,'d2'); BOT.say('d2 done');
  BOT.tp(-142,-39.2,Math.PI/2); await BOT.sleep(500); BOT.tp(-130,-39.2,Math.PI/2);
  await BOT.until(()=>G.state.scene===10,45,'scene10'); BOT.say('events fired: '+['ev_steps','ev_shadow','ev_door','ev_breath','ev_pipes','ev_chair','ev_own'].filter(k=>G.fired(k)).join(',')+' in '+((performance.now()-t0)/1000).toFixed(0)+'s');
  window.RUN4_DONE=true;
})().catch(e=>BOT.say('RUN4 error '+e+' '+(e&&e.stack||'').slice(0,300)));
return 'started'; })()
