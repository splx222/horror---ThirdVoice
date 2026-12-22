(async()=>{ window.RUN8_DONE=false;
window.RUN8=(async()=>{
  await BOT.sleep(3000); BOT.tp(-218.2,-44.6,0); await BOT.sleep(2500); BOT.tp(-218.2,-47.6,0); await BOT.sleep(1500);
  BOT.say('child room labels: '+BOT.labels().filter(l=>/Магнит|Включить|Взять/.test(l)&&/@-2[0-9][0-9],-?[0-9]+,-(4[6-9]|5[0-9]|6[0-9])/.test(l)).join('|'));
  const t0=performance.now(); await BOT.use(/Магнитофон|Включить магнитофон/); await BOT.until(()=>G.fired('childDone'),90,'childDone'); BOT.say('child tape+fade total '+((performance.now()-t0)/1000).toFixed(1)+'s');
  BOT.tp(-218.2,-46.6,Math.PI); await BOT.sleep(500); BOT.tp(-218.2,-44.2,Math.PI);
  await BOT.until(()=>G.state.scene===14,20,'scene14'); BOT.say('scene 14 corridor');
  const t1=performance.now(); const path=[[-230.5,-39.2,Math.PI/2],[-234,-39,Math.PI/2],[-238,-39,Math.PI/2],[-241.4,-40.5,Math.PI],[-241.4,-45,Math.PI],[-241.4,-48.6,Math.PI/2],[-245,-48.6,Math.PI/2],[-249,-48.6,Math.PI/2],[-253.4,-47,0],[-253.4,-42,0],[-253.4,-37,0],[-253.4,-35.4,Math.PI/2],[-257,-35.4,Math.PI/2],[-261,-35.4,Math.PI/2]];
  for (const [x,z,y] of path){ BOT.tp(x,z,y); await BOT.sleep(1300); }
  const h=G.world.areas.hall; BOT.say('morph shown '+h.props.morph.filter(m=>m.visible).length+'/'+h.props.morph.length+'; rooms revealed '+h.props.rooms.filter(r=>r.revealed).length);
  BOT.tp(-266,-39.2,Math.PI*1.5);
  await BOT.until(()=>G.state.scene===15,20,'scene15'); BOT.say('scene 15 started after corridor '+((performance.now()-t1)/1000).toFixed(1)+'s');
  window.RUN8_DONE=true;
})().catch(e=>BOT.say('RUN8 error '+e+' '+(e&&e.stack||'').slice(0,300)));
return 'started'; })()
