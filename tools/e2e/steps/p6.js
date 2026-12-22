(async()=>{ window.RUN6_DONE=false;
window.RUN6=(async()=>{
  await BOT.use(/нужен пропуск|Закрыто/); await BOT.sleep(1500); BOT.say('archive door: '+BOT.labels().filter(l=>/@-19[0-9],/.test(l)).join('|'));
  BOT.tp(-192.4,-46,Math.PI/2);
  // docs on the table
  for (const re of [/Отчёт об инциденте/,/Заметки Элизабет/,/Экстренный протокол/]) { await BOT.use(re); await BOT.examineDone(6); }
  // drawers near the card: open the nearest few
  const card=()=>G.world.inter.find(it=>/Медицинское дело 09-D/.test(typeof it.label==='function'?it.label():it.label)); // also while its drawer is still shut (then it cannot be taken)
  const c=card(); const cp=G.act.anchorOf(c)(); BOT.say('card at '+cp.toArray().map(v=>v.toFixed(1)));
  const ds=BOT.find(/Выдвинуть ящик/).sort((a,b)=>G.act.anchorOf(a)().distanceTo(cp)-G.act.anchorOf(b)().distanceTo(cp));
  for (let k=0;k<ds.length && !(c.can?c.can():true) ;k++){}
  BOT.say('card can='+(c.can?c.can():'n/a'));
  if (c.can && !c.can()) { for (const it of ds.slice(0,4)) { const n=BOT.nearPoint(G.act.anchorOf(it)()); if(n) BOT.tp(n.x,n.z,n.yaw); await BOT.sleep(200); BOT.say('open drawer'); it.onUse(it); await BOT.sleep(400); await BOT.until(()=>!G.actBusy,20,'act'); if(c.can()) break; } }
  await BOT.use(/Ваша фотография/); await BOT.examineDone(3);
  await BOT.use(/Медицинское дело 09-D/); BOT.say('reading card'); await BOT.sleep(7000); await BOT.key('KeyR'); BOT.say('card closed; waiting N2');
  await BOT.choose(false); await BOT.until(()=>G.fired('n2done'),30,'n2done'); BOT.say('n2 done; moving on');
  await BOT.sleep(1500); BOT.tp(-213,-39.2,Math.PI/2); await BOT.sleep(300);
  { const d=BOT.find(/Заперто|Открыть/).filter(it=>{const p=G.act.anchorOf(it)(); return p.x<-214&&p.x>-218;})[0]; if(d){ await BOT.use(/./,{}).catch(()=>{}); } }
  BOT.tp(-217.4,-39.2,Math.PI/2); await BOT.until(()=>G.state.scene===12,15,'scene12'); BOT.say('scene 12; labels: '+BOT.labels().filter(l=>/кассет|NOV|HOME|DIRECTOR|Вставить/.test(l)).join('|'));
  window.RUN6_DONE=true;
})().catch(e=>BOT.say('RUN6 error '+e+' '+(e&&e.stack||'').slice(0,300)));
return 'started'; })()
