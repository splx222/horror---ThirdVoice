(async()=>{ window.RUN9_DONE=false;
window.RUN9=(async()=>{
  const P=G.player; const eye={x:-284.3,y:G.world.areas.hall.origin.y+1.62,z:-39};
  const face=()=>{ const e=P.camera.position; P.yaw=Math.atan2(-(eye.x-e.x),-(eye.z-e.z)); P.pitch=Math.atan2(eye.y-e.y,Math.hypot(eye.x-e.x,eye.z-e.z)); };
  BOT.tp(-266,-39.2,Math.PI*1.5); const iv=setInterval(face,60); const t0=performance.now();
  await BOT.choose(false); clearInterval(iv); BOT.say('N3 answered silent');
  await BOT.until(()=>G.state.scene===16,90,'scene16'); BOT.say('scene 15 total '+((performance.now()-t0)/1000).toFixed(1)+'s; eye='+G.state.eyeContact);
  BOT.say('hall labels: '+BOT.labels().filter(l=>/@-2[6-9][0-9],/.test(l)).join('|'));
  window.RUN9_DONE=true;
})().catch(e=>BOT.say('RUN9 error '+e+' '+(e&&e.stack||'').slice(0,300)));
return 'started'; })()
