(async()=>{ window.RUN11_DONE=false; window.CHOICE=window.CHOICE||'A';
window.RUN11=(async()=>{
  const h=G.world.areas.hall; const blockedA=h.props.rubble[0].col.enabled; BOT.say('route A blocked='+blockedA+'; variants='+JSON.stringify(G.state.variants));
  const x=blockedA?-296:-266; const pts=blockedA?[[-282,-48.6],[-296,-52],[-296,-60],[-300,-62.6],[-305.4,-66],[-305.4,-75],[-305.4,-79.4],[-300,-79.4],[-296,-85],[-296,-92]]:[[-272,-47],[-266,-53],[-266,-61],[-262,-65.4],[-258.6,-70],[-258.6,-79.4],[-263,-79.4],[-266,-85],[-266,-92]];
  const t0=performance.now(); let prev=G.player.pos.clone();
  await BOT.until(()=>G.chase.state==='hunt'||G.chase.state==='stalk',20,'hunt'); 
  for (const [px,pz] of pts){ BOT.tp(px,pz,Math.PI); await BOT.sleep(900); BOT.say('at '+px+','+pz+' chase='+G.chase.state+' catches='+G.model.caught); }
  await BOT.until(()=>G.player.pos.z<-91,10,'panel zone'); await BOT.sleep(5000); BOT.say('at panel, ECHO state='+G.chase.state+'; labels: '+BOT.labels().filter(l=>/Аварийн|камеру/.test(l)).join('|')+' nameSpoken='+G.state.nameSpoken);
  const re = window.CHOICE==='A'?/Аварийное уничтожение/:window.CHOICE==='B'?/Аварийный выход/:/Открыть камеру/;
  await BOT.use(re); BOT.say('pressed '+window.CHOICE+' total chase+panel '+((performance.now()-t0)/1000).toFixed(1)+'s');
  window.RUN11_DONE=true;
})().catch(e=>BOT.say('RUN11 error '+e+' '+(e&&e.stack||'').slice(0,300)));
return 'started'; })()
