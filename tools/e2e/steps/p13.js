(async()=>{ window.RUN13_DONE=false;
window.RUN13=(async()=>{
  G.state.nameSpoken=2; G.state.names.N1='spoke'; G.state.names.N3='spoke'; G.story.go(17); await BOT.sleep(500);
  const h=G.world.areas.hall; const blockedA=h.props.rubble[0].col.enabled; const pts=blockedA?[[-282,-48.6],[-296,-52],[-296,-60],[-300,-62.6],[-305.4,-66],[-305.4,-75],[-305.4,-79.4],[-300,-79.4],[-296,-85],[-296,-92]]:[[-272,-47],[-266,-53],[-266,-61],[-262,-65.4],[-258.6,-70],[-258.6,-79.4],[-263,-79.4],[-266,-85],[-266,-92]];
  await BOT.until(()=>G.chase.state==='hunt'||G.chase.state==='search',30,'hunt');
  for (const [px,pz] of pts){ BOT.tp(px,pz,Math.PI); await BOT.sleep(900); }
  await BOT.sleep(6000);
  // try destruct: should be locked
  await BOT.use(/Аварийное уничтожение/); await BOT.sleep(2500);
  BOT.say('after pressing A: scene='+G.state.scene+' (should still be 17) ending='+G.state.ending+' screen text: '+[...document.querySelectorAll('#sub, #subs, .sub')].map(e=>e.textContent).join('|'));
  const scr=G.world.areas.hall.props.panelScreen; 
  window.RUN13_DONE=true;
})().catch(e=>BOT.say('RUN13 error '+e+' '+(e&&e.stack||'').slice(0,300)));
return 'started'; })()
