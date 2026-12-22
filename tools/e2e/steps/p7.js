(async()=>{ window.RUN7_DONE=false;
window.RUN7=(async()=>{
  for (const [re,len] of [[/NOV 19 #1/,10.5],[/NOV 19 #2/,9.5],[/HOME/,11]]) { BOT.say('watching '+re); await BOT.use(re); await BOT.sleep((len+3.5)*1000); }
  BOT.say('after 3 tapes; waiting for the audio tape to appear'); 
  await BOT.until(()=>BOT.find(/кассет|Кассета/).filter(i=>{const l=typeof i.label==='function'?i.label():i.label; return !/Вставить/.test(l)}).length>0,25,'log4 appears');
  BOT.say('labels: '+BOT.labels().filter(l=>/кассет|Кассета/i.test(l)).join('|'));
  const it=BOT.find(/кассет|Кассета/).filter(i=>{const l=typeof i.label==='function'?i.label():i.label; return !/Вставить/.test(l)})[0];
  if (it) { const n=BOT.nearPoint(G.act.anchorOf(it)()); if(n) BOT.tp(n.x,n.z,n.yaw); await BOT.sleep(300); it.onUse(it); await BOT.until(()=>G.examining,12,'examine'); await BOT.sleep(2000); await BOT.key('KeyE'); await BOT.sleep(600); const t=performance.now(); await BOT.until(()=>!G.itemsSys.playing&&!G.examining&&!G.actBusy,120,'tape'); BOT.say('LOG4 playback '+((performance.now()-t)/1000).toFixed(1)+'s'); }
  await BOT.until(()=>G.state.scene===13,20,'scene13'); BOT.say('scene13 labels: '+BOT.labels().filter(l=>/Магнит|Включить/.test(l)).join('|'));
  window.RUN7_DONE=true;
})().catch(e=>BOT.say('RUN7 error '+e+' '+(e&&e.stack||'').slice(0,300)));
return 'started'; })()
