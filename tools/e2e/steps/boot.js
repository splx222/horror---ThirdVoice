(async()=>{ await import('/tools/bot.js'); BOT.t0=performance.now();
const S=G.story, og=S.go.bind(S); if(!S._hk){S._hk=1; S.go=(n)=>{ BOT.say('>>> SCENE '+n+' start'); return og(n); };}
const ce=console.error; console.error=(...a)=>{BOT.say('console.error '+a.map(x=>String((x&&x.stack)||(x&&x.message)||x)).join(' ').slice(0,400)); ce(...a)};
window.addEventListener('error',e=>BOT.say('JS ERROR '+e.message));
BOT.aim=async(re)=>{const its=BOT.find(re); if(!its.length) return false; const it=its[0], P=G.player, p=G.act.anchorOf(it)(), e=P.camera.position.clone(); let ok=false; for(let r=0;r<=0.2&&!ok;r+=0.02) for(let k=0;k<(r?12:1)&&!ok;k++){ const a=k*Math.PI/6, dx=Math.cos(a)*r, dy=Math.sin(a)*r; P.yaw=Math.atan2(-(p.x+dx-e.x),-(p.z-e.z)); P.pitch=Math.atan2(p.y+dy-e.y,Math.hypot(p.x+dx-e.x,p.z-e.z)); if(G.world.pick(P.camera,2.6)===it) ok=true; } await BOT.sleep(300); return ok;};
BOT.takePlay=async(re,read=2)=>{ BOT.say('takePlay '+re); await BOT.use(re); await BOT.until(()=>G.examining,12,'examine'); await BOT.sleep(read*1000); await BOT.key('KeyE'); await BOT.sleep(600); const t=performance.now(); await BOT.until(()=>!G.itemsSys.playing&&!G.examining&&!G.actBusy,120,'tape done'); BOT.say('tape playback '+((performance.now()-t)/1000).toFixed(1)+'s'); };
BOT.choose=async(speak)=>{ await BOT.until(()=>G.ui.choiceOpen,60,'choice'); await BOT.sleep(1200); await BOT.key(speak?'Digit2':'Digit1'); BOT.say('choice '+(speak?'SPEAK':'silent')); };
return 'boot ok'; })()
