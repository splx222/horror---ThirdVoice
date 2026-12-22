(async()=>{ window.RUN3_DONE=false;
window.RUN3=(async()=>{
  BOT.say('scene7 walk'); BOT.tp(-100,-39,Math.PI/2); await BOT.sleep(2500);
  BOT.tp(-112,-39,Math.PI/2); await BOT.sleep(2500); BOT.tp(-124,-39,Math.PI/2); await BOT.sleep(6000);
  // Observation 2 (door on the corridor's south side at x -139)
  { const d=BOT.find(/^Открыть$/).filter(it=>{const p=G.act.anchorOf(it)(); return Math.abs(p.x+139)<1.2&&Math.abs(p.z+40.4)<1;})[0]; if(d){ const n=BOT.nearPoint(G.act.anchorOf(d)()); if(n) BOT.tp(n.x,n.z,n.yaw); await BOT.sleep(250); BOT.say('open O2'); d.onUse(d); await BOT.sleep(400); await BOT.until(()=>!G.actBusy,20,'act'); await BOT.sleep(700);} else BOT.say('O2 door not found'); }
  BOT.tp(-139,-42.6,Math.PI); await BOT.until(()=>G.state.scene===8,20,'scene8'); BOT.say('scene 8 labels: '+BOT.labels().filter(l=>/запис|Магнит/i.test(l)).join('|'));
  await BOT.use(/Включить запис|Магнитофон/); await BOT.until(()=>G.fired('exp34'),90,'exp34'); BOT.say('exp34 played');
  await BOT.until(()=>G.state.scene===9,30,'scene9'); BOT.say('scene9');
  window.RUN3_DONE=true;
})().catch(e=>BOT.say('RUN3 error '+e+' '+(e&&e.stack||'').slice(0,300)));
return 'started'; })()
