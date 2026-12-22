(async()=>{ window.RUN2_DONE=false;
window.RUN2=(async()=>{
  const it=BOT.find(/Взять кассету/).filter(i=>G.act.anchorOf(i)().x<-26)[0]; const n=BOT.nearPoint(G.act.anchorOf(it)()); if(n) BOT.tp(n.x,n.z,n.yaw); await BOT.sleep(300);
  BOT.say('use LOG3'); it.onUse(it); await BOT.until(()=>G.examining,12,'examine'); await BOT.sleep(2000); await BOT.key('KeyE'); await BOT.sleep(600);
  const t=performance.now(); await BOT.until(()=>!G.itemsSys.playing&&!G.examining&&!G.actBusy,120,'tape'); BOT.say('LOG3 playback '+((performance.now()-t)/1000).toFixed(1)+'s tapes='+Object.keys(G.state.tapes));
  await BOT.until(()=>G.state.scene===6,30,'scene6'); await BOT.until(()=>BOT.find(/Ответить на звонок/).length>0,20,'ring');
  await BOT.use(/Ответить на звонок/); await BOT.choose(false);
  await BOT.until(()=>G.fired('phoneDone'),90,'phoneDone'); BOT.say('phone call over');
  await BOT.sleep(2000);
  const sp=G.world.ensure('medical').spawns.landing; BOT.say('walking to landing '+JSON.stringify(sp));
  BOT.tp(-60,-39.5,Math.PI/2); await BOT.sleep(800); BOT.tp(-84,-39.5,Math.PI/2); await BOT.sleep(500); BOT.tp(sp.x,sp.z,sp.yaw,sp.y);
  await BOT.until(()=>G.state.scene===7,20,'scene7'); BOT.say('RUN2 end, sc='+G.state.scene);
  window.RUN2_DONE=true;
})().catch(e=>BOT.say('RUN2 error '+e+' '+(e&&e.stack||'').slice(0,300)));
return 'started'; })()
