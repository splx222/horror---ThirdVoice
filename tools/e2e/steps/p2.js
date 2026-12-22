(async()=>{ window.RUN2_DONE=false;
window.RUN2=(async()=>{
  { const d=BOT.find(/^Открыть$/).filter(it=>G.act.anchorOf(it)().x<-25)[0]; if(d){ const n=BOT.nearPoint(G.act.anchorOf(d)()); if(n) BOT.tp(n.x,n.z,n.yaw); await BOT.sleep(250); BOT.say('open locker-room door'); d.onUse(d); await BOT.sleep(400); await BOT.until(()=>!G.actBusy,20,'act'); await BOT.sleep(800); } }
  const cas=()=>BOT.find(/Взять кассету/).filter(it=>G.act.anchorOf(it)().x<-26);
  const lockers=BOT.find(/Открыть шкафчик/);
  for (const l of lockers){ if(cas().length) break; const p=G.act.anchorOf(l)(); const n=BOT.nearPoint(p); if(n) BOT.tp(n.x,n.z,n.yaw); await BOT.sleep(200); BOT.say('locker open'); l.onUse(l); await BOT.sleep(400); await BOT.until(()=>!G.actBusy,20,'act'); await BOT.sleep(400); }
  BOT.say('cassette visible? '+cas().length+' lockerlabels '+BOT.labels().filter(l=>/шкафчик|Взять/.test(l)).join(' | '));
  if (cas().length) await BOT.takePlay(/Взять кассету/); 
  BOT.say('LOG3 done? '+!!G.state.tapes.LOG3);
  // scene 6: phone
  await BOT.until(()=>G.state.scene===6,30,'scene6'); await BOT.until(()=>BOT.find(/Ответить на звонок/).length>0,20,'ring');
  await BOT.use(/Ответить на звонок/); await BOT.choose(false);
  await BOT.until(()=>G.fired('phoneDone'),90,'phoneDone'); BOT.say('phone call over');
  // walk to the medical wing (corridor is long): put the player at the stairs landing
  await BOT.sleep(2000);
  const sp=G.world.ensure('medical').spawns.landing; BOT.say('walking to landing '+JSON.stringify(sp));
  BOT.tp(-60,-39.5,Math.PI/2); await BOT.sleep(800); BOT.tp(-84,-39.5,Math.PI/2); await BOT.sleep(500); BOT.tp(sp.x,sp.z,sp.yaw,sp.y);
  await BOT.until(()=>G.state.scene===7,20,'scene7'); BOT.say('RUN2 end, sc='+G.state.scene);
  window.RUN2_DONE=true;
})().catch(e=>BOT.say('RUN2 error '+e+' '+(e&&e.stack||'').slice(0,200)));
return 'started'; })()
