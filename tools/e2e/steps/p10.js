(async()=>{ window.RUN10_DONE=false;
window.RUN10=(async()=>{
  await BOT.use(/Протокол аварийного отключения/); await BOT.examineDone(8);
  await BOT.until(()=>G.state.scene===17,30,'scene17'); const t0=performance.now(); BOT.say('scene17 start');
  await BOT.until(()=>G.chase&&G.chase.state&&G.chase.state!=='idle'&&G.chase.state!=='halted',40,'chase begin'); BOT.say('chase began '+((performance.now()-t0)/1000).toFixed(1)+'s after scene 17 start; state='+G.chase.state);
  for (let i=0;i<5;i++){ await BOT.sleep(2000); BOT.say('chase state='+G.chase.state+' echo='+G.echo.group.position.toArray().map(v=>v.toFixed(0))+' player='+G.player.pos.toArray().map(v=>v.toFixed(0))); }
  window.RUN10_DONE=true;
})().catch(e=>BOT.say('RUN10 error '+e+' '+(e&&e.stack||'').slice(0,300)));
return 'started'; })()
