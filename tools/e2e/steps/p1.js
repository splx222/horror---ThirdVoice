(async()=>{
await import('/tools/bot.js'); BOT.t0=performance.now();
const S=G.story, og=S.go.bind(S); if(!S._hk){S._hk=1; S.go=(n)=>{ BOT.say('>>> SCENE '+n+' start'); return og(n); };}
const ce=console.error; console.error=(...a)=>{BOT.say('console.error '+a.map(x=>String(x&&x.message||x)).join(' ').slice(0,200)); ce(...a)};
window.addEventListener('error',e=>BOT.say('JS ERROR '+e.message));
BOT.aim=async(re)=>{const its=BOT.find(re); if(!its.length) return false; const it=its[0], P=G.player, p=G.act.anchorOf(it)(), e=P.camera.position.clone(); let ok=false; for(let r=0;r<=0.2&&!ok;r+=0.02) for(let k=0;k<(r?12:1)&&!ok;k++){ const a=k*Math.PI/6, dx=Math.cos(a)*r, dy=Math.sin(a)*r; P.yaw=Math.atan2(-(p.x+dx-e.x),-(p.z-e.z)); P.pitch=Math.atan2(p.y+dy-e.y,Math.hypot(p.x+dx-e.x,p.z-e.z)); if(G.world.pick(P.camera,2.6)===it) ok=true; } await BOT.sleep(300); return ok;};
BOT.take=async(re,read=3)=>{ if(!await BOT.aim(re)){BOT.say('missing '+re);return;} BOT.say('take '+re); await BOT.key('KeyE'); await BOT.until(()=>G.examining,12,'examine'); await BOT.sleep(read*1000); await BOT.key('KeyR'); await BOT.until(()=>!G.examining&&!G.actBusy,10,'examine close'); };
BOT.takePlay=async(re,read=2)=>{ BOT.say('takePlay '+re); await BOT.use(re); await BOT.until(()=>G.examining,12,'examine'); await BOT.sleep(read*1000); await BOT.key('KeyE'); await BOT.sleep(600); const t=performance.now(); await BOT.until(()=>!G.itemsSys.playing&&!G.examining&&!G.actBusy,120,'tape done'); BOT.say('tape playback '+((performance.now()-t)/1000).toFixed(1)+'s'); };
BOT.openNearest=async(re,x0,x1,near)=>{ const ds=BOT.find(re).filter(it=>{const p=G.act.anchorOf(it)(); return p.x<x1&&p.x>x0;}); if(!ds.length) return false; const cp=near; if(cp) ds.sort((a,b)=>G.act.anchorOf(a)().distanceTo(cp)-G.act.anchorOf(b)().distanceTo(cp)); const it=ds[0]; const p=G.act.anchorOf(it)(); const n=BOT.nearPoint(p); if(n) BOT.tp(n.x,n.z,n.yaw); await BOT.sleep(200); BOT.say('open '+(typeof it.label==='function'?it.label():it.label)); it.onUse(it); await BOT.sleep(400); await BOT.until(()=>!G.actBusy,20,'act'); return true; };
BOT.choose=async(speak)=>{ await BOT.until(()=>G.ui.choiceOpen,60,'choice'); await BOT.sleep(1200); await BOT.key(speak?'Digit2':'Digit1'); BOT.say('choice '+(speak?'SPEAK':'silent')); };
window.RUN1=(async()=>{
  // scene 1
  await BOT.until(()=>G.state.scene===1,10,'s1'); await BOT.sleep(4500);
  for (const re of [/Фонарик/,/Кассетный магнитофон/,/Пропуск/,/Фотография/]) { if (BOT.find(re).length) await BOT.take(re,2); }
  await BOT.until(()=>BOT.find(/Выйти из машины/).length,90,'exit handle'); await BOT.use(/Выйти из машины/); await BOT.until(()=>G.state.scene===2,30,'scene2'); await BOT.sleep(1500);
  // scene 2
  await BOT.use(/Открыть ворота/); await BOT.until(()=>G.world.areas.ground.gate.open,15,'gate');
  BOT.tp(0,-12,Math.PI); await BOT.sleep(1500); BOT.tp(0,-20,Math.PI); await BOT.sleep(2500); BOT.tp(-1,-30,Math.PI); BOT.tp(-8,-33.5,Math.PI/2);
  await BOT.until(()=>G.state.scene===3,10,'scene3'); await BOT.sleep(800);
  // scene 3
  await BOT.use(/Взять: Журнал/); await BOT.examineDone(6); await BOT.use(/Взять: План/); await BOT.examineDone(6);
  await BOT.use(/Включить питание/); await BOT.until(()=>G.state.power.guard,20,'power'); await BOT.sleep(3500);
  BOT.tp(-6,-34,Math.PI); await BOT.sleep(2500);
  await BOT.use(/Вызвать лифт/); await BOT.until(()=>G.elevatorReady,25,'elev'); await BOT.use(/DOWN/);
  await BOT.until(()=>G.state.scene===5,120,'scene5'); BOT.say('arrived admin'); await BOT.sleep(500);
  // scene 5: the tapes are found where the game put them (the admin wing's layout is generated, so no fixed coordinates)
  const tapeAt=(k)=>{ const m=G.world.areas.admin.props[k].mesh; return m.getWorldPosition(m.position.clone()); };
  const doorNear=async(pos)=>{ const ds=BOT.find(/^Открыть$/).sort((a,b)=>G.act.anchorOf(a)().distanceTo(pos)-G.act.anchorOf(b)().distanceTo(pos)); if(ds.length&&G.act.anchorOf(ds[0])().distanceTo(pos)<9){ const d=ds[0], n=BOT.nearPoint(G.act.anchorOf(d)()); if(n) BOT.tp(n.x,n.z,n.yaw); await BOT.sleep(250); BOT.say('open door near tape'); d.onUse(d); await BOT.sleep(400); await BOT.until(()=>!G.actBusy,20,'act'); await BOT.sleep(600); } };
  await doorNear(tapeAt('log1')); await BOT.openNearest(/Выдвинуть ящик/,-1e9,1e9,tapeAt('log1')); await BOT.sleep(400); await BOT.takePlay(/Взять кассету/);
  BOT.say('LOG1 heard? '+!!G.state.tapes.LOG1);
  await doorNear(tapeAt('log2')); await BOT.openNearest(/Выдвинуть ящик/,-1e9,1e9,tapeAt('log2')); await BOT.sleep(400); await BOT.takePlay(/Взять кассету/);
  BOT.say('LOG2 heard? '+!!G.state.tapes.LOG2);
  BOT.say('LOG2 done');
  window.RUN1_DONE=true;
})().catch(e=>BOT.say('RUN1 error '+e));
return 'started';
})()
