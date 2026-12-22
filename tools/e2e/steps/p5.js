(async()=>{ window.RUN5_DONE=false;
window.RUN5=(async()=>{
  BOT.say('scene10: looking away then at echo');
  await BOT.until(()=>G.echo.group.visible,40,'echo visible');
  BOT.say('echo visible at '+G.echo.group.position.toArray().map(v=>v.toFixed(0)));
  const P=G.player; const face=()=>{ const e=P.camera.position, p=G.echo.group.position; P.yaw=Math.atan2(-(p.x-e.x),-(p.z-e.z)); P.pitch=0; };
  const iv=setInterval(face,100); await BOT.until(()=>!G.echo.group.visible,40,'echo gone'); clearInterval(iv); BOT.say('echo gone (lights out/emergency)');
  await BOT.sleep(5000);
  BOT.tp(-148,-39.2,Math.PI/2); await BOT.sleep(500); BOT.tp(-151.3,-39.2,Math.PI/2); await BOT.sleep(500); BOT.tp(-157,-39.2,Math.PI/2); await BOT.sleep(500); BOT.tp(-163,-39.2,Math.PI/2);
  await BOT.until(()=>G.state.scene===11,20,'scene11'); BOT.say('arrived archive: '+BOT.labels().filter(l=>{const m=l.match(/@(-?\d+),/); return m&&+m[1]<-165}).join(' | '));
  window.RUN5_DONE=true;
})().catch(e=>BOT.say('RUN5 error '+e+' '+(e&&e.stack||'').slice(0,300)));
return 'started'; })()
